import { useWishlist } from "@/contexts/WishlistContext";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, ShoppingBag, Trash2, X } from "lucide-react";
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
import { toast } from "sonner";

interface WishlistSidebarProps {
  open: boolean;
  onClose: () => void;
}

const WishlistSidebar = ({ open, onClose }: WishlistSidebarProps) => {
  const { wishlistItems, removeFromWishlist, wishlistCount } = useWishlist();
  const { addToCart } = useCart();
  const wishlist = useAppPagesUi()?.wishlist;
  const global = useAppPagesUi()?.global;
  const closeLabel = uiLabel(global?.closeLabel);
  const productFallback = uiLabel(global?.productFallbackName);
  const titlePrefix = uiLabel(wishlist?.sidebarTitlePrefix) ?? "Favorilerim";
  const addToCartLabel = uiLabel(wishlist?.sidebarAddToCartLabel) ?? "Sepete Ekle";
  const exploreButton =
    uiLabel(wishlist?.sidebarExploreButton) ??
    uiLabel(wishlist?.pageStartShopping) ??
    "Alışverişe Başla";
  const addAllLabel = uiLabel(wishlist?.pageAddAllToCart) ?? "Tümünü Sepete Ekle";
  const productUnit = uiLabel(wishlist?.pageProductUnit) ?? "ürün";
  const viewAllLabel = uiLabel(wishlist?.pageTitle) ?? "Tüm Favoriler";

  const handleAddAllToCart = async () => {
    try {
      for (const product of wishlistItems) {
        await addToCart(product);
      }
      if (uiLabel(wishlist?.addAllSuccessToast)) {
        toast.success(wishlist!.addAllSuccessToast!);
      }
    } catch {
      if (uiLabel(wishlist?.addAllErrorToast)) {
        toast.error(wishlist!.addAllErrorToast!);
      }
    }
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        className="flex h-full w-full flex-col gap-0 border-l-0 p-0 shadow-2xl sm:w-[400px] sm:max-w-[400px]"
        onCloseAutoFocus={preventAutoFocusScroll}
      >
        {/* Header */}
        <div className="shrink-0 border-b border-border/60 bg-background/95 px-5 pb-3 pt-4 backdrop-blur-sm">
          <SheetHeader className="space-y-0 pr-10">
            <SheetTitle className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                <Heart className="h-4 w-4 fill-current" />
              </span>
              <span className="flex items-center gap-2">
                {titlePrefix}
                {wishlistCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-semibold text-white tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </span>
            </SheetTitle>
          </SheetHeader>
          <SheetClose className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-muted/80 text-muted-foreground opacity-100 ring-offset-background transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
            <X className="h-4 w-4" />
            {closeLabel && <span className="sr-only">{closeLabel}</span>}
          </SheetClose>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-muted/60">
              <Heart className="h-9 w-9 text-muted-foreground/50" />
            </div>
            {uiLabel(wishlist?.sidebarEmptyTitle) && (
              <p className="mb-1 text-base font-semibold text-foreground">
                {wishlist!.sidebarEmptyTitle}
              </p>
            )}
            {uiLabel(wishlist?.sidebarEmptyDescription) && (
              <p className="mb-8 max-w-[240px] text-center text-sm leading-relaxed text-muted-foreground">
                {wishlist!.sidebarEmptyDescription}
              </p>
            )}
            <SheetClose asChild>
              <Link to="/shop">
                <Button className="btn-gradient gap-2 rounded-full px-6 shadow-md shadow-primary/20">
                  {exploreButton}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </SheetClose>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Items */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <div className="space-y-4">
                {wishlistItems.map((item) => (
                  <article
                    key={item.id}
                    className="flex gap-4 border-b border-border/50 pb-4 last:border-0 last:pb-0"
                  >
                    <Link
                      to={`/product/${item.id}`}
                      onClick={onClose}
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/40"
                    >
                      <img
                        src={getImageUrl(item.image)}
                        alt={cleanProductTitle(item.name) || productFallback || ""}
                        className="h-full w-full object-cover object-center"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 flex-1 text-[15px] font-medium leading-snug">
                          <Link
                            to={`/product/${item.id}`}
                            onClick={onClose}
                            className="line-clamp-2 text-foreground transition-colors hover:text-primary"
                          >
                            {cleanProductTitle(item.name) || productFallback}
                          </Link>
                        </h3>
                        <p className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground">
                          ₺{item.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 rounded-lg border-border/60 px-3 text-xs font-medium"
                          onClick={() => addToCart(item)}
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {addToCartLabel}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFromWishlist(item.id)}
                          className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-border/60 bg-background px-5 py-3">
              <div className="mb-2.5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Toplam</p>
                  <p className="text-xl font-bold tabular-nums tracking-tight text-foreground">
                    {wishlistCount} {productUnit}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  size="lg"
                  className="btn-gradient h-11 w-full rounded-xl text-sm font-semibold shadow-lg shadow-primary/25"
                  onClick={handleAddAllToCart}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {addAllLabel}
                </Button>

                <SheetClose asChild>
                  <Link to="/wishlist" className="block">
                    <Button
                      variant="ghost"
                      size="lg"
                      className="h-9 w-full rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    >
                      {viewAllLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </SheetClose>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default WishlistSidebar;
