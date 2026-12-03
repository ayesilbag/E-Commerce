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

  const discountPercent = product.originalPrice && product.originalPrice > product.price ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
  const badgeLabel =
    product.badge === 'Sale' ? saleBadge : product.badge ? newBadge : undefined;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAdding) return;
    setIsAdding(true);
    try {
      await addToCart(product);
      if (uiLabel(productUi?.cardAddSuccessTitle)) {
        toast.success(productUi!.cardAddSuccessTitle!, { description: product.name, duration: 2000 });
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
      className="group relative bg-card rounded-2xl overflow-hidden border border-border/80 transition-all duration-300 hover:shadow-lg hover:border-primary/35 hover:-translate-y-1 flex flex-col h-full"
    >
      {discountPercent > 0 ? (
        <div className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-full text-[11px] font-bold text-white bg-rose-500 shadow-xs">
          -%{discountPercent}
        </div>
      ) : product.badge && badgeLabel && (
        <div className={`
          absolute top-2 md:top-4 left-2 md:left-4 z-10 px-1.5 xs:px-2 py-0.5 md:py-1 rounded text-xs font-medium text-white
          ${product.badge === 'Sale' ? 'bg-red-500' : 'bg-primary'}
        `}>
          {badgeLabel}
        </div>
      )}

      {wishlistAriaLabel && (
      <button
        className={`absolute top-2 right-2 z-10 w-7 h-7 flex items-center justify-center rounded-full shadow-sm border transition-colors
          ${isInWishlist(product.id)
            ? "bg-card text-red-500 border-red-200 dark:border-red-900"
            : "bg-card/90 text-muted-foreground border-border hover:text-red-400"}`}
        onClick={handleWishlist}
        aria-label={wishlistAriaLabel}
      >
        <Heart size={13} className={isInWishlist(product.id) ? "fill-red-500" : ""} />
      </button>
      )}

      <div className="relative aspect-square overflow-hidden bg-white dark:bg-muted/20">
        <img
          src={getImageUrl(product.image)}
          alt={cleanProductTitle(product.name)}
          loading="lazy"
          className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
        />

        {addToCartLabel && (
        <div className="absolute bottom-0 left-0 right-0 p-1.5 md:p-2 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 md:flex hidden">
          <Button
            className="btn-gradient flex-1 text-xs"
            size="sm"
            onClick={handleAddToCart}
            disabled={isAdding}
          >
            {isAdding ? <Loader2 size={12} className="mr-1 animate-spin" /> : <ShoppingBag className="mr-1" size={12} />}
            {isAdding ? addToCartSubmitting : addToCartLabel}
          </Button>
        </div>
        )}
      </div>

      <div className="p-2.5 xs:p-3 md:p-4 flex flex-col flex-1">
        <div className="flex items-center mb-1 md:mb-2">
          <div className="flex items-center">
            {Array(5).fill(0).map((_, i) => (
              <Star
                key={i}
                size={10}
                className={i < Math.round(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/50"}
              />
            ))}
          </div>
          <span className="text-xs text-muted-foreground ml-1">({product.rating})</span>
        </div>

        <h3 className="font-medium text-foreground text-sm line-clamp-2 mb-1">
          {cleanProductTitle(product.name)}
        </h3>

        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {cleanProductSnippet(product.description)}
        </p>

        <div className="flex items-baseline mt-auto pt-2.5">
          <span className="font-bold text-base text-foreground">₺{product.price.toFixed(2)}</span>
          {product.originalPrice && (
            <span className="ml-1 text-xs text-muted-foreground line-through">
              ₺{product.originalPrice.toFixed(2)}
            </span>
          )}
        </div>

        {addToCartLabel && (
        <Button
          className="btn-gradient w-full text-xs mt-2 h-8 md:hidden"
          size="sm"
          onClick={handleAddToCart}
          disabled={isAdding}
        >
          {isAdding ? <Loader2 size={12} className="mr-1 animate-spin" /> : <ShoppingBag size={12} className="mr-1" />}
          {isAdding ? addToCartSubmitting : addToCartLabel}
        </Button>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
