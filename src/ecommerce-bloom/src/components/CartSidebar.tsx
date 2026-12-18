import { useEffect, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, Truck, LogIn } from "lucide-react";
import { getProducts } from "@/services/products.service";
import type { Product } from "@/types";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";
import { cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

const formatTry = (value: number) =>
  `₺${value.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const CartSidebar = ({ open, onClose }: CartSidebarProps) => {
  const { isAuthenticated } = useAuth();
  const { cartItems, addToCart, removeFromCart, updateQuantity, cartTotal, cartCount } = useCart();
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!open || cartItems.length === 0) return;
    let cancelled = false;
    getProducts({ page: 1, limit: 6, sort: "featured" })
      .then((res) => {
        if (cancelled) return;
        const inCartIds = new Set(cartItems.map((c) => c.product?.id));
        setSuggestedProducts(res.items.filter((p) => !inCartIds.has(p.id)).slice(0, 2));
      })
      .catch(() => {
        if (!cancelled) setSuggestedProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, cartItems]);

  const cart = useAppPagesUi()?.cart;
  const global = useAppPagesUi()?.global;
  const productFallback = uiLabel(global?.productFallbackName);
  const titlePrefix = uiLabel(cart?.titlePrefix) || "Sepetim";

  const settings = useSiteSettings();
  const freeShippingLimit =
    Number((settings as unknown as { freeShippingThreshold?: number })?.freeShippingThreshold) || 500;
  const remainingForFreeShipping = Math.max(0, freeShippingLimit - cartTotal);
  const freeShippingProgress = Math.min(100, Math.round((cartTotal / freeShippingLimit) * 100));

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full max-w-sm sm:max-w-md flex flex-col p-0 gap-0 bg-card">
        {/* Üst Başlık */}
        <SheetHeader className="px-5 py-4 border-b border-border/80 text-left">
          <SheetTitle className="flex items-center gap-2.5 text-base font-extrabold tracking-tight pr-8">
            <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span>{titlePrefix}</span>
            {cartCount > 0 && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                {cartCount}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 px-6 py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted/70 flex items-center justify-center mb-4">
              <ShoppingBag className="h-7 w-7 text-muted-foreground/60" />
            </div>
            {uiLabel(cart?.emptyTitle) && (
              <p className="text-base font-bold text-foreground mb-1">{cart!.emptyTitle}</p>
            )}
            {uiLabel(cart?.emptyDescription) && (
              <p className="text-xs text-muted-foreground max-w-xs mb-6 leading-relaxed">
                {cart!.emptyDescription}
              </p>
            )}
            {uiLabel(cart?.continueShoppingButton) && (
              <SheetClose asChild>
                <Button asChild className="rounded-full bg-primary hover:opacity-90 text-primary-foreground px-6 h-10 text-xs font-bold">
                  <Link to="/shop">{cart!.continueShoppingButton}</Link>
                </Button>
              </SheetClose>
            )}
          </div>
        ) : (
          <>
            {/* Ücretsiz Kargo Çubuğu */}
            <div className="px-5 py-3 bg-primary/[0.05] border-b border-border/60">
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Truck className="w-3.5 h-3.5 text-primary shrink-0" />
                  {remainingForFreeShipping > 0 ? (
                    <>
                      Ücretsiz kargo için{" "}
                      <strong className="text-primary font-bold">
                        {formatTry(remainingForFreeShipping)}
                      </strong>{" "}
                      kaldı
                    </>
                  ) : (
                    <strong className="text-primary font-bold">Ücretsiz kargo kazandınız!</strong>
                  )}
                </span>
                <span className="text-[11px] font-bold text-primary shrink-0">
                  %{freeShippingProgress}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-primary/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            {/* Sepet Ürünleri */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cartItems.map((item) => {
                const title = cleanProductTitle(item.product?.name) || productFallback || "";
                const unitPrice = item.product?.price ?? 0;

                return (
                  <div
                    key={item.product?.id}
                    className="flex items-center gap-3.5 p-2.5 rounded-2xl bg-background/70 border border-border/70"
                  >
                    <Link
                      to={`/product/${item.product?.id}`}
                      onClick={onClose}
                      className="h-16 w-16 shrink-0 rounded-xl bg-white border border-border/50 p-1.5 overflow-hidden flex items-center justify-center"
                    >
                      <img
                        src={getImageUrl(item.product?.image)}
                        alt={title}
                        className="h-full w-full object-contain"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.product?.id}`}
                          onClick={onClose}
                          className="text-xs font-bold text-foreground hover:text-primary line-clamp-2 leading-snug"
                        >
                          {title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => item.product?.id && removeFromCart(item.product.id)}
                          aria-label="Ürünü kaldır"
                          className="text-muted-foreground/60 hover:text-destructive p-1 -mr-1 -mt-0.5 transition-colors shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2.5">
                        <div className="inline-flex items-center rounded-full border border-border bg-card h-7 px-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              item.product?.id && updateQuantity(item.product.id, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            aria-label="Azalt"
                            className="w-6 h-6 rounded-full flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-35 transition-colors"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-foreground">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              item.product?.id && updateQuantity(item.product.id, item.quantity + 1)
                            }
                            disabled={
                              typeof item.product?.stock === "number" &&
                              item.product.stock > 0 &&
                              item.quantity >= item.product.stock
                            }
                            aria-label="Artır"
                            title={
                              typeof item.product?.stock === "number" &&
                              item.product.stock > 0 &&
                              item.quantity >= item.product.stock
                                ? `Stokta en fazla ${item.product.stock} adet var`
                                : "Artır"
                            }
                            className="w-6 h-6 rounded-full flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-35 transition-colors"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <p className="text-sm font-extrabold text-foreground tracking-tight">
                          {formatTry(unitPrice * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Sade Önerilenler */}
              {suggestedProducts.length > 0 && (
                <div className="pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                    Tamamlayıcı Ürünler
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {suggestedProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between p-2 rounded-2xl bg-muted/35 border border-border/60 gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Link
                            to={`/product/${item.id}`}
                            onClick={onClose}
                            className="w-9 h-9 rounded-lg bg-white p-1 border border-border/50 shrink-0 overflow-hidden"
                          >
                            <img
                              src={getImageUrl(item.image)}
                              alt={cleanProductTitle(item.name)}
                              className="w-full h-full object-contain"
                            />
                          </Link>
                          <div className="min-w-0">
                            <Link
                              to={`/product/${item.id}`}
                              onClick={onClose}
                              className="text-[11px] font-semibold text-foreground hover:text-primary line-clamp-1 block"
                            >
                              {cleanProductTitle(item.name)}
                            </Link>
                            <p className="text-[11px] font-extrabold text-foreground">
                              {formatTry(item.price)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="w-full py-1 rounded-full text-[11px] font-bold bg-card border border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          + Sepete Ekle
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Alt Özet & Aksiyon */}
            <SheetFooter className="px-5 py-4 border-t border-border/80 bg-muted/25">
              <div className="w-full space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {uiLabel(cart?.subtotalLabel) || "Ara Toplam"}
                  </span>
                  <span className="text-xl font-extrabold text-foreground tracking-tight">
                    {formatTry(cartTotal)}
                  </span>
                </div>

                {isAuthenticated ? (
                  uiLabel(cart?.checkoutButton) && (
                    <SheetClose asChild>
                      <Button
                        asChild
                        className="w-full bg-primary hover:opacity-90 text-primary-foreground rounded-full h-11 text-sm font-bold shadow-md transition-all"
                      >
                        <Link to="/order">{cart!.checkoutButton}</Link>
                      </Button>
                    </SheetClose>
                  )
                ) : (
                  uiLabel(cart?.loginAndContinueButton) && (
                    <div className="space-y-2">
                      <SheetClose asChild>
                        <Button
                          asChild
                          className="w-full bg-primary hover:opacity-90 text-primary-foreground rounded-full h-11 text-sm font-bold shadow-md gap-2 transition-all"
                        >
                          <Link to="/login" state={{ from: "/order" }}>
                            <LogIn size={15} />
                            {cart!.loginAndContinueButton}
                          </Link>
                        </Button>
                      </SheetClose>
                      {uiLabel(cart?.loginRequiredNote) && (
                        <p className="text-[11px] text-center text-muted-foreground">
                          {cart!.loginRequiredNote}
                        </p>
                      )}
                    </div>
                  )
                )}

                {uiLabel(cart?.continueShoppingButton) && (
                  <div className="flex justify-center pt-0.5">
                    <SheetClose asChild>
                      <Link
                        to="/shop"
                        className="text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
                      >
                        {cart!.continueShoppingButton}
                      </Link>
                    </SheetClose>
                  </div>
                )}
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartSidebar;
