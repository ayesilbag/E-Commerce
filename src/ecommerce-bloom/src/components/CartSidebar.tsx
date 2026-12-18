import { useEffect, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  LogIn,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { preventAutoFocusScroll } from "@/lib/focus-utils";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { getProducts } from "@/services/products.service";
import type { Product } from "@/types";

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

const formatTry = (value: number) =>
  `₺${value.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const CartSidebar = ({ open, onClose }: CartSidebarProps) => {
  const { isAuthenticated } = useAuth();
  const { cartItems, addToCart, removeFromCart, updateQuantity, cartTotal, cartCount } = useCart();
  const settings = useSiteSettings();
  const cart = useAppPagesUi()?.cart;
  const global = useAppPagesUi()?.global;
  const productFallback = uiLabel(global?.productFallbackName);
  const closeLabel = uiLabel(global?.closeLabel);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);

  const titlePrefix = uiLabel(cart?.titlePrefix);
  const subtotalLabel = uiLabel(cart?.subtotalLabel) ?? "Ara Toplam";
  const shippingNote =
    uiLabel(cart?.shippingNote) ?? "Kargo ve vergiler ödeme sırasında hesaplanır.";
  const loginNote =
    uiLabel(cart?.loginRequiredNote) ??
    "Giriş yaparak siparişlerinizi takip edin ve bir sonraki alışverişinizde daha hızlı ödeme yapın.";
  const guestButton = uiLabel(cart?.guestCheckoutButton) ?? "Üye Olmadan Devam Et";
  const loginButton = uiLabel(cart?.loginAndContinueButton) ?? "Giriş Yap ve Devam Et";
  const checkoutButton = uiLabel(cart?.checkoutButton) ?? "Ödemeye Geç";
  const continueShopping = uiLabel(cart?.continueShoppingButton) ?? "Alışverişe Devam Et";

  const freeShippingLimit =
    Number((settings as unknown as { freeShippingThreshold?: number }).freeShippingThreshold) || 500;
  const remainingForFreeShipping = Math.max(0, freeShippingLimit - cartTotal);
  const freeShippingProgress = Math.min(100, Math.round((cartTotal / freeShippingLimit) * 100));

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

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        className="flex h-full w-full flex-col gap-0 border-l-0 p-0 shadow-2xl sm:w-[400px] sm:max-w-[400px]"
        onCloseAutoFocus={preventAutoFocusScroll}
      >
        <div className="shrink-0 border-b border-border/60 bg-background/95 px-5 pb-3 pt-4 backdrop-blur-sm">
          {titlePrefix && (
            <SheetHeader className="space-y-0 pr-10">
              <SheetTitle className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <span className="flex items-center gap-2">
                  {titlePrefix}
                  {cartCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </span>
              </SheetTitle>
            </SheetHeader>
          )}
          <SheetClose className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-muted/80 text-muted-foreground opacity-100 ring-offset-background transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
            <X className="h-4 w-4" />
            {closeLabel && <span className="sr-only">{closeLabel}</span>}
          </SheetClose>
        </div>

        {cartItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-muted/60">
              <ShoppingBag className="h-9 w-9 text-muted-foreground/50" />
            </div>
            {uiLabel(cart?.emptyTitle) && (
              <p className="mb-1 text-base font-semibold text-foreground">{cart!.emptyTitle}</p>
            )}
            {uiLabel(cart?.emptyDescription) && (
              <p className="mb-8 max-w-[240px] text-center text-sm leading-relaxed text-muted-foreground">
                {cart!.emptyDescription}
              </p>
            )}
            <SheetClose asChild>
              <Link to="/shop">
                <Button className="btn-gradient gap-2 rounded-full px-6 shadow-md shadow-primary/20">
                  {continueShopping}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </SheetClose>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="px-5 py-3 bg-primary/[0.05] border-b border-border/60">
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Truck className="w-3.5 h-3.5 text-primary shrink-0" />
                  {remainingForFreeShipping > 0 ? (
                    <>
                      Ücretsiz kargo için{" "}
                      <strong className="text-primary font-bold">{formatTry(remainingForFreeShipping)}</strong>{" "}
                      kaldı
                    </>
                  ) : (
                    <strong className="text-primary font-bold">Ücretsiz kargo kazandınız!</strong>
                  )}
                </span>
                <span className="text-[11px] font-bold text-primary shrink-0">%{freeShippingProgress}</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-primary/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <div className="space-y-4">
                {cartItems.map((item) => {
                  const title = cleanProductTitle(item.product?.name) || productFallback || "";
                  const unitPrice = item.product?.price ?? 0;
                  const atStockLimit =
                    typeof item.product?.stock === "number" &&
                    item.product.stock > 0 &&
                    item.quantity >= item.product.stock;

                  return (
                    <article
                      key={item.product?.id}
                      className="flex gap-4 border-b border-border/50 pb-4 last:border-0 last:pb-0"
                    >
                      <Link
                        to={`/product/${item.product?.id}`}
                        onClick={onClose}
                        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/40"
                      >
                        <img
                          src={getImageUrl(item.product?.image)}
                          alt={title}
                          className="h-full w-full object-cover object-center"
                        />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="min-w-0 flex-1 text-[15px] font-medium leading-snug">
                            <Link
                              to={`/product/${item.product?.id}`}
                              onClick={onClose}
                              className="line-clamp-2 text-foreground transition-colors hover:text-primary"
                            >
                              {title}
                            </Link>
                          </h3>
                          <p className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground">
                            {formatTry(unitPrice * item.quantity)}
                          </p>
                        </div>

                        {unitPrice > 0 && item.quantity > 1 && (
                          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                            {formatTry(unitPrice)} × {item.quantity}
                          </p>
                        )}

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-border/60 bg-background">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-none rounded-l-lg hover:bg-muted"
                              onClick={() =>
                                item.product?.id && updateQuantity(item.product.id, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <span className="min-w-[2rem] px-1 text-center text-sm font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-none rounded-r-lg hover:bg-muted"
                              onClick={() =>
                                item.product?.id && updateQuantity(item.product.id, item.quantity + 1)
                              }
                              disabled={atStockLimit}
                              title={
                                atStockLimit
                                  ? `Stokta en fazla ${item.product?.stock} adet var`
                                  : "Artır"
                              }
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => item.product?.id && removeFromCart(item.product.id)}
                            className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Remove"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {suggestedProducts.length > 0 && (
                <div className="pt-4">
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
                            <p className="text-[11px] font-extrabold text-foreground">{formatTry(item.price)}</p>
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

            <div className="shrink-0 border-t border-border/60 bg-background px-5 py-3">
              <div className="mb-2.5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{subtotalLabel}</p>
                  <p className="text-xl font-bold tabular-nums tracking-tight text-foreground">
                    {formatTry(cartTotal)}
                  </p>
                </div>
                <p className="max-w-[52%] text-right text-[11px] leading-snug text-muted-foreground">
                  {shippingNote}
                </p>
              </div>

              <div className="space-y-2">
                {isAuthenticated ? (
                  <SheetClose asChild>
                    <Link to="/order" className="block">
                      <Button
                        size="lg"
                        className="btn-gradient h-11 w-full rounded-xl text-sm font-semibold shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30"
                      >
                        {checkoutButton}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </SheetClose>
                ) : (
                  <>
                    <p className="text-xs leading-relaxed text-muted-foreground">{loginNote}</p>
                    <SheetClose asChild>
                      <Link to="/login" state={{ from: "/order" }} className="block">
                        <Button
                          size="lg"
                          className="btn-gradient h-11 w-full rounded-xl text-sm font-semibold shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30"
                        >
                          <LogIn className="h-4 w-4" />
                          {loginButton}
                        </Button>
                      </Link>
                    </SheetClose>
                    <div className="relative py-0.5">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-border/60" />
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-background px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          veya
                        </span>
                      </div>
                    </div>
                    <SheetClose asChild>
                      <Link to="/order" className="block">
                        <Button
                          variant="ghost"
                          size="lg"
                          className="h-9 w-full rounded-xl text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                        >
                          {guestButton}
                        </Button>
                      </Link>
                    </SheetClose>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartSidebar;
