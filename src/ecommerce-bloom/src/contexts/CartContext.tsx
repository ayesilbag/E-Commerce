import React, { createContext, useState, useContext, useEffect, useCallback } from "react";
import type { Product } from "@/types";
import { toast } from "@/components/ui/sonner";
import {
  getCart,
  addToCart as apiAddToCart,
  updateCartItem as apiUpdateCartItem,
  removeFromCart as apiRemoveFromCart,
  clearCart as apiClearCart,
} from "@/services/cart.service";
import { getToken } from "@/lib/api-client";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { uiLabel } from "@/hooks/useAppPagesUi";

type CartItem = {
  product: Product;
  quantity: number;
};

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  isInCart: (productId: string) => boolean;
  cartTotal: number;
  cartCount: number;
  refreshCart: () => Promise<void>;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const convertApiCart = (apiCart: any): CartItem[] =>
  (apiCart.items || []).map((item: any) => ({
    product: {
      id: item.productId,
      name: item.productName,
      image: item.productImage,
      price: item.price,
      stock: typeof item.stock === "number" ? item.stock : undefined,
    } as Product,
    quantity: item.quantity,
  }));

const CART_STORAGE_KEY = "bizdenalbizdensat_cart";

const saveCartToStorage = (items: CartItem[]) => {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {}
};

const loadCartFromStorage = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadCartFromStorage());
  const [isCartOpen, setCartOpen] = useState(false);
  const initialLoadDone = React.useRef(false);
  const siteSettings = useSiteSettings();
  const contextUi = siteSettings.storefrontContent?.appPagesUi?.context;

  const setAndPersistCart = useCallback((updater: CartItem[] | ((prev: CartItem[]) => CartItem[])) => {
    setCartItems((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveCartToStorage(next);
      return next;
    });
  }, []);

  const refreshCart = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const apiCart: any = await getCart();
      const items = convertApiCart(apiCart);
      setCartItems(items);
      saveCartToStorage(items);
    } catch (error) {
      console.error("Error refreshing cart:", error);
    }
  }, []);

  const { isAuthenticated } = useAuth();

  // Unified auth+cart handler:
  // - On mount with token: just load API cart (no guest merge, already logged in)
  // - On login transition: merge guest items then load API cart
  // - On logout: clear local cart
  useEffect(() => {
    const handleAuthChange = async () => {
      if (isAuthenticated) {
        if (!initialLoadDone.current) {
          // First mount while already authenticated — just load API cart, skip guest merge
          initialLoadDone.current = true;
          await refreshCart();
        } else {
          // User just logged in — merge guest items (captured before login cleared storage)
          const guestItems = loadCartFromStorage();
          initialLoadDone.current = true;
          try {
            if (guestItems.length > 0) {
              await Promise.allSettled(
                guestItems.map((item) =>
                  apiAddToCart({ productId: item.product.id, quantity: item.quantity })
                )
              );
            }
          } catch {
            // Merge errors are silent
          }
          await refreshCart();
        }
      } else {
        if (initialLoadDone.current) {
          // User just logged out — clear cart
          setCartItems([]);
          saveCartToStorage([]);
        }
        initialLoadDone.current = false;
      }
    };
    handleAuthChange();
  }, [isAuthenticated]);

  const addToCart = async (product: Product, quantity = 1) => {
    const availableStock = typeof product.stock === "number" ? product.stock : undefined;
    if (availableStock !== undefined) {
      if (availableStock <= 0) {
        toast.error("Stokta yok", {
          description: `"${product.name}" şu anda stokta bulunmamaktadır.`,
        });
        return;
      }
      const existingQty = cartItems.find((item) => item.product?.id === product.id)?.quantity ?? 0;
      if (existingQty + quantity > availableStock) {
        toast.error("Yetersiz stok", {
          description: `Stokta yalnızca ${availableStock} adet bulunmaktadır.`,
        });
        return;
      }
    }

    const token = getToken();

    if (token) {
      try {
        await apiAddToCart({ productId: product.id, quantity });
        await refreshCart();
        if (uiLabel(contextUi?.cartAddSuccessTitle)) {
          toast.success(contextUi!.cartAddSuccessTitle!, {
            description: product.name,
          });
        }
      } catch (error) {
        if (uiLabel(contextUi?.cartAddErrorTitle)) {
          toast.error(contextUi!.cartAddErrorTitle!, {
            description: error instanceof Error ? error.message : contextUi?.cartAddErrorFallback || undefined,
          });
        }
        throw error;
      }
    } else {
      setAndPersistCart((prev) => {
        const existing = prev.find((item) => item.product?.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product?.id === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [...prev, { product, quantity }];
      });
      setCartOpen(true);
      if (uiLabel(contextUi?.cartAddSuccessTitle)) {
        toast.success(contextUi!.cartAddSuccessTitle!, {
          description: product.name,
        });
      }
    }
  };

  const removeFromCart = async (productId: string) => {
    const token = getToken();

    if (token) {
      try {
        await apiRemoveFromCart(productId);
        await refreshCart();
        if (uiLabel(contextUi?.cartRemoveInfoTitle)) {
          toast.info(contextUi!.cartRemoveInfoTitle!, {
            description: uiLabel(contextUi?.cartRemoveInfoDescription) ? contextUi!.cartRemoveInfoDescription! : undefined,
          });
        }
      } catch (error) {
        if (uiLabel(contextUi?.cartRemoveErrorTitle)) {
          toast.error(contextUi!.cartRemoveErrorTitle!, {
            description: error instanceof Error ? error.message : contextUi?.cartRemoveErrorFallback || undefined,
          });
        }
        throw error;
      }
    } else {
      setAndPersistCart((prev) => prev.filter((item) => item.product?.id !== productId));
      if (uiLabel(contextUi?.cartRemoveInfoTitle)) {
        toast.info(contextUi!.cartRemoveInfoTitle!, {
          description: uiLabel(contextUi?.cartRemoveInfoDescription) ? contextUi!.cartRemoveInfoDescription! : undefined,
        });
      }
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (quantity < 1) return;

    const currentItem = cartItems.find((item) => item.product?.id === productId);
    const availableStock =
      typeof currentItem?.product?.stock === "number" ? currentItem.product.stock : undefined;
    if (availableStock !== undefined && availableStock > 0 && quantity > availableStock) {
      toast.error("Yetersiz stok", {
        description: `Stokta yalnızca ${availableStock} adet bulunmaktadır.`,
      });
      return;
    }

    const token = getToken();

    if (token) {
      try {
        await apiUpdateCartItem(productId, { quantity });
        await refreshCart();
      } catch (error) {
        if (uiLabel(contextUi?.cartQuantityErrorTitle)) {
          toast.error(contextUi!.cartQuantityErrorTitle!, {
            description: error instanceof Error ? error.message : undefined,
          });
        }
        throw error;
      }
    } else {
      setAndPersistCart((prev) =>
        prev.map((item) =>
          item.product?.id === productId ? { ...item, quantity } : item
        )
      );
    }
  };

  const clearCart = async () => {
    const token = getToken();

    if (token) {
      try {
        await apiClearCart();
        setCartItems([]);
        saveCartToStorage([]);
        if (uiLabel(contextUi?.cartClearSuccessTitle)) {
          toast.success(contextUi!.cartClearSuccessTitle!);
        }
      } catch (error) {
        if (uiLabel(contextUi?.cartClearErrorTitle)) {
          toast.error(contextUi!.cartClearErrorTitle!, {
            description: error instanceof Error ? error.message : contextUi?.cartClearErrorFallback || undefined,
          });
        }
        throw error;
      }
    } else {
      setCartItems([]);
      saveCartToStorage([]);
      if (uiLabel(contextUi?.cartClearSuccessTitle)) {
        toast.success(contextUi!.cartClearSuccessTitle!);
      }
    }
  };

  const isInCart = (productId: string) =>
    cartItems.some((item) => item.product?.id === productId);

  const cartTotal = cartItems.reduce(
    (total, item) => total + (item.product?.price ?? 0) * item.quantity,
    0
  );

  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isInCart,
        cartTotal,
        cartCount,
        refreshCart,
        isCartOpen,
        setCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
