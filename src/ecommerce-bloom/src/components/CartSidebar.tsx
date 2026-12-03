import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X, LogIn } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose
} from "@/components/ui/sheet";
import { cleanProductSnippet, cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

const CartSidebar = ({ open, onClose }: CartSidebarProps) => {
  const { isAuthenticated } = useAuth();
  const { cartItems, removeFromCart, updateQuantity, cartTotal, cartCount } = useCart();
  const cart = useAppPagesUi()?.cart;
  const global = useAppPagesUi()?.global;
  const productFallback = uiLabel(global?.productFallbackName);
  const closeLabel = uiLabel(global?.closeLabel);

  const titlePrefix = uiLabel(cart?.titlePrefix);
  const settings = useSiteSettings();
  const freeShippingLimit =
    Number((settings as unknown as { freeShippingThreshold?: number })?.freeShippingThreshold) || 500;
  const remainingForFreeShipping = Math.max(0, freeShippingLimit - cartTotal);
  const freeShippingProgress = Math.min(100, Math.round((cartTotal / freeShippingLimit) * 100));

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full max-w-sm sm:max-w-md flex flex-col p-3 xs:p-4 md:p-6">
        {titlePrefix && (
        <SheetHeader className="space-y-0.5 pr-6">
          <SheetTitle className="flex items-center gap-2 text-sm">
            <ShoppingBag className="h-4 xs:h-5 md:h-5 w-4 xs:w-5 md:w-5" />
            {titlePrefix} ({cartCount})
          </SheetTitle>
        </SheetHeader>
        )}
        <SheetClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none">
          <X className="h-4 w-4" />
          {closeLabel && <span className="sr-only">{closeLabel}</span>}
        </SheetClose>

        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 py-8 xs:py-10 md:py-12">
            <ShoppingBag className="h-12 xs:h-14 md:h-16 w-12 xs:w-14 md:w-16 text-muted-foreground/50 mb-3 xs:mb-4 md:mb-4" />
            {uiLabel(cart?.emptyTitle) && (
              <p className="text-sm font-medium text-muted-foreground mb-1">{cart!.emptyTitle}</p>
            )}
            {uiLabel(cart?.emptyDescription) && (
              <p className="text-xs xs:text-sm md:text-sm text-muted-foreground text-center mb-4 xs:mb-6 md:mb-6">{cart!.emptyDescription}</p>
            )}
            {uiLabel(cart?.continueShoppingButton) && (
            <SheetClose asChild>
              <Link to="/shop">
                <Button variant="outline" className="text-sm h-9">{cart!.continueShoppingButton}</Button>
              </Link>
            </SheetClose>
            )}
          </div>
        ) : (
          <>
            <div className="mt-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground mb-1.5">
                <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                {remainingForFreeShipping > 0 ? (
                  <span>
                    Ücretsiz kargo için <strong className="text-emerald-700 dark:text-emerald-400">₺{remainingForFreeShipping.toFixed(2)}</strong> daha ekleyin!
                  </span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                    Tebrikler! Ücretsiz kargo kazandınız.
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 rounded-full bg-emerald-950/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 xs:py-5 md:py-5">
              <div className="space-y-3 xs:space-y-4 md:space-y-4">
                {cartItems.map((item) => (
                  <div key={item.product?.id} className="flex gap-2 xs:gap-3 md:gap-4 border-b pb-3 xs:pb-4 md:pb-4">
                    <div className="h-20 xs:h-24 md:h-24 w-20 xs:w-24 md:w-24 flex-shrink-0 rounded-xl border bg-white p-1 overflow-hidden">
                      <img
                        src={getImageUrl(item.product?.image)}
                        alt={cleanProductTitle(item.product?.name) || productFallback || ''}
                        className="h-full w-full object-contain object-center"
                      />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div>
                        <div className="flex justify-between text-xs font-medium gap-1">
                          <h3>
                            <Link to={`/product/${item.product?.id}`} onClick={onClose} className="hover:text-primary line-clamp-2 font-semibold">
                              {cleanProductTitle(item.product?.name) || productFallback}
                            </Link>
                          </h3>
                          <p className="flex-shrink-0 font-bold">₺{((item.product?.price ?? 0) * item.quantity).toFixed(2)}</p>
                        </div>
                        {item.product?.description && (
                        <p className="mt-0.5 xs:mt-1 md:mt-1 text-xs text-muted-foreground line-clamp-1">
                          {cleanProductSnippet(item.product.description, 70)}
                        </p>
                        )}
                      </div>
                      <div className="flex flex-1 items-end justify-between mt-1 xs:mt-2 md:mt-2">
                        <div className="flex items-center">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-6 w-6 xs:h-7 xs:w-7 md:h-7 md:w-7"
                            onClick={() => item.product?.id && updateQuantity(item.product.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="h-2.5 xs:h-3 md:h-3 w-2.5 xs:w-3 md:w-3" />
                          </Button>
                          <span className="mx-1.5 xs:mx-2 md:mx-2 w-6 xs:w-8 md:w-8 text-center text-xs xs:text-sm md:text-sm">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-6 w-6 xs:h-7 xs:w-7 md:h-7 md:w-7"
                            onClick={() => item.product?.id && updateQuantity(item.product.id, item.quantity + 1)}
                          >
                            <Plus className="h-2.5 xs:h-3 md:h-3 w-2.5 xs:w-3 md:w-3" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => item.product?.id && removeFromCart(item.product.id)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 h-6 w-6 xs:h-7 xs:w-7 md:h-8 md:w-8 p-0"
                        >
                          <Trash2 className="h-3 xs:h-3.5 md:h-4 w-3 xs:w-3.5 md:w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <SheetFooter className="border-t pt-3 xs:pt-4 md:pt-4">
              <div className="w-full space-y-2 xs:space-y-3 md:space-y-3">
                {uiLabel(cart?.subtotalLabel) && (
                <div className="flex justify-between text-sm font-medium">
                  <p>{cart!.subtotalLabel}</p>
                  <p>₺{cartTotal.toFixed(2)}</p>
                </div>
                )}
                {uiLabel(cart?.shippingNote) && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {cart!.shippingNote}
                </p>
                )}
                <div className="pt-2 xs:pt-3 md:pt-3">
                  {isAuthenticated ? (
                    uiLabel(cart?.checkoutButton) && (
                    <SheetClose asChild>
                      <Link to="/order">
                        <Button className="w-full bg-primary text-primary-foreground h-9 text-sm">
                          {cart!.checkoutButton}
                        </Button>
                      </Link>
                    </SheetClose>
                    )
                  ) : (
                    (uiLabel(cart?.loginRequiredNote) || uiLabel(cart?.loginAndContinueButton)) && (
                    <div className="space-y-2">
                      {uiLabel(cart?.loginRequiredNote) && (
                      <p className="text-xs text-center text-muted-foreground">
                        {cart!.loginRequiredNote}
                      </p>
                      )}
                      {uiLabel(cart?.loginAndContinueButton) && (
                      <SheetClose asChild>
                        <Link to="/login" state={{ from: "/order" }}>
                          <Button className="w-full bg-primary text-primary-foreground h-9 text-sm gap-2">
                            <LogIn size={14} />
                            {cart!.loginAndContinueButton}
                          </Button>
                        </Link>
                      </SheetClose>
                      )}
                    </div>
                    )
                  )}
                </div>
                {uiLabel(cart?.continueShoppingButton) && (
                <div className="flex justify-center">
                  <SheetClose asChild>
                    <Link to="/shop" className="text-xs xs:text-sm md:text-sm font-medium text-primary hover:text-foreground">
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
