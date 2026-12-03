import { useState } from "react";
import type { Product } from "@/types";
import { cleanProductSnippet, cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { Button } from "@/components/ui/button";
import { Heart, Loader2, ShoppingBag, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { toast } from "sonner";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

interface ProductCardProps {
  product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const [isAdding, setIsAdding] = useState(false);
  const productUi = useAppPagesUi()?.product;

  const addToCartLabel = uiLabel(productUi?.cardAddToCartButton);
  const addToCartSubmitting = uiLabel(productUi?.cardAddToCartSubmitting);
  const saleBadge = uiLabel(productUi?.saleBadge);
  const newBadge = uiLabel(productUi?.newBadge);
  const wishlistAriaLabel = uiLabel(productUi?.cardWishlistAriaLabel);

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const badgeLabel =
    product.badge === "Sale" ? saleBadge : product.badge ? newBadge : undefined;

  const displayTitle = cleanProductTitle(product.name);
  const displaySnippet = cleanProductSnippet(product.description, 105);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAdding) return;
    setIsAdding(true);
    try {
      await addToCart(product);
      if (uiLabel(productUi?.cardAddSuccessTitle)) {
        toast.success(productUi!.cardAddSuccessTitle!, { description: displayTitle, duration: 2000 });
      }
    } catch {
      if (uiLabel(productUi?.cardAddErrorToast)) {
        toast.error(productUi!.cardAddErrorToast!);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  return (
    <Link
      to={`/product/${product.id}`}
      className="group relative bg-card rounded-3xl overflow-hidden border border-border/80 transition-all duration-300 hover:shadow-xl hover:border-emerald-500/40 hover:-translate-y-1 flex flex-col h-full p-2.5"
    >
      {/* Görsel Sahnesi */}
      <div className="relative aspect-[4/3] sm:aspect-square overflow-hidden rounded-2xl bg-[#F4F3EF] dark:bg-muted/30">
        {discountPercent > 0 ? (
          <div className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white bg-[#0B1F1A] shadow-sm">
            -%{discountPercent}
          </div>
        ) : product.badge && badgeLabel ? (
          <div className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full text-[11px] font-bold text-white bg-emerald-600 shadow-sm">
            {badgeLabel}
          </div>
        ) : null}

        {wishlistAriaLabel && (
          <button
            className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 flex items-center justify-center rounded-full shadow-sm border transition-all
              ${isInWishlist(product.id)
                ? "bg-white text-rose-500 border-rose-200"
                : "bg-white/90 text-muted-foreground border-border/60 hover:text-rose-500 hover:scale-105"}`}
            onClick={handleWishlist}
            aria-label={wishlistAriaLabel}
          >
            <Heart size={14} className={isInWishlist(product.id) ? "fill-rose-500" : ""} />
          </button>
        )}

        <img
          src={getImageUrl(product.image)}
          alt={displayTitle}
          loading="lazy"
          className="w-full h-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* İçerik */}
      <div className="pt-3 px-1.5 pb-1 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="inline-flex items-center gap-1 bg-muted/80 px-2 py-0.5 rounded-full">
            <Star size={11} className="fill-amber-400 text-amber-400" />
            <span className="text-[11px] font-semibold text-foreground">{product.rating || "5.0"}</span>
          </div>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-[11px] text-muted-foreground line-through">
              ₺{product.originalPrice.toFixed(2)}
            </span>
          )}
        </div>

        <h3 className="font-bold text-foreground text-sm leading-snug line-clamp-2 mb-1 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
          {displayTitle}
        </h3>

        {displaySnippet && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-3">
            {displaySnippet}
          </p>
        )}

        <div className="mt-auto pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
          <span className="font-extrabold text-base sm:text-lg text-foreground tracking-tight">
            ₺{product.price.toFixed(2)}
          </span>

          {addToCartLabel && (
            <Button
              className="bg-[#0B1F1A] hover:bg-emerald-600 text-white rounded-full text-xs font-semibold px-3.5 h-8 shadow-xs transition-colors"
              size="sm"
              onClick={handleAddToCart}
              disabled={isAdding}
            >
              {isAdding ? <Loader2 size={13} className="mr-1 animate-spin" /> : <ShoppingBag size={13} className="mr-1" />}
              <span className="hidden xs:inline">{isAdding ? addToCartSubmitting : addToCartLabel}</span>
            </Button>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
