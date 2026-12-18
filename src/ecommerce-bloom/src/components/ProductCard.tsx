import { useEffect, useState } from "react";
import type { Product } from "@/types";
import { cleanProductSnippet, cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { getProductReviews } from "@/services/products.service";
import { Button } from "@/components/ui/button";
import { Eye, Heart, Loader2, Scale, ShoppingBag, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCompare } from "@/contexts/CompareContext";
import { toast } from "sonner";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import QuickViewModal from "./QuickViewModal";

type RatingSummary = { rating: number; reviewCount: number };
const ratingCache = new Map<string, RatingSummary>();
const ratingInFlight = new Map<string, Promise<RatingSummary>>();

function fetchCachedRating(productId: string): Promise<RatingSummary> {
  const cached = ratingCache.get(productId);
  if (cached) return Promise.resolve(cached);
  const existing = ratingInFlight.get(productId);
  if (existing) return existing;

  const req = getProductReviews(productId, { page: 1, limit: 20 })
    .then((res) => {
      const items = res.items ?? [];
      const summary: RatingSummary =
        items.length > 0
          ? {
              rating: Number((items.reduce((s, r) => s + r.rating, 0) / items.length).toFixed(1)),
              reviewCount: res.total || items.length,
            }
          : { rating: 0, reviewCount: 0 };
      ratingCache.set(productId, summary);
      return summary;
    })
    .catch(() => ({ rating: 0, reviewCount: 0 }))
    .finally(() => {
      ratingInFlight.delete(productId);
    });

  ratingInFlight.set(productId, req);
  return req;
}

interface ProductCardProps {
  product: Product;
  layout?: "grid" | "list";
}

const ProductCard = ({ product, layout = "grid" }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { toggleCompare, isInCompare } = useCompare();
  const inCompare = isInCompare(product.id);
  const [isAdding, setIsAdding] = useState(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [liveRating, setLiveRating] = useState<RatingSummary>(() => {
    if (product.rating > 0) {
      return { rating: product.rating, reviewCount: product.reviewCount || 0 };
    }
    return ratingCache.get(product.id) ?? { rating: 0, reviewCount: 0 };
  });
  const productUi = useAppPagesUi()?.product;

  useEffect(() => {
    if (product.rating > 0) {
      setLiveRating({ rating: product.rating, reviewCount: product.reviewCount || 0 });
      return;
    }
    let active = true;
    fetchCachedRating(product.id).then((summary) => {
      if (active) setLiveRating(summary);
    });
    return () => {
      active = false;
    };
  }, [product.id, product.rating, product.reviewCount]);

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
  const displaySnippet = cleanProductSnippet(product.description, 105, displayTitle);
  const secondaryImage = product.images?.find((img) => img && img !== product.image);
  const isOutOfStock = typeof product.stock === "number" && product.stock <= 0;
  const isLowStock = typeof product.stock === "number" && product.stock > 0 && product.stock <= 5;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAdding || isOutOfStock) return;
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

  if (layout === "list") {
    return (
      <>
        <Link
          to={`/product/${product.id}`}
          className="group relative w-full min-w-0 bg-card rounded-2xl overflow-hidden border border-border/80 transition-all duration-200 hover:shadow-md hover:border-primary/40 flex flex-col lg:flex-row items-stretch lg:items-center gap-4 p-3 sm:p-4"
        >
          {/* Sol: Sabit Boyutlu Ürün Görseli */}
          <div className="relative w-full lg:w-36 h-44 lg:h-36 shrink-0 overflow-hidden rounded-xl bg-white border border-border/40">
            {discountPercent > 0 ? (
              <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white bg-[#E63946] shadow-xs">
                -%{discountPercent}
              </div>
            ) : product.badge && badgeLabel ? (
              <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[11px] font-bold text-primary-foreground bg-primary shadow-xs">
                {badgeLabel}
              </div>
            ) : null}

            <img
              src={getImageUrl(product.image)}
              alt={displayTitle}
              loading="lazy"
              className="w-full h-full object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-105"
            />
          </div>

          {/* Orta: Başlık, Puan, Açıklama */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            {liveRating.rating > 0 && (
              <div className="flex items-center gap-2 mb-1.5">
                <div className="inline-flex items-center gap-1 bg-muted/80 px-2 py-0.5 rounded-full">
                  <Star size={11} className="fill-amber-400 text-amber-400" />
                  <span className="text-[11px] font-semibold text-foreground">
                    {liveRating.rating.toFixed(1)}
                  </span>
                  {liveRating.reviewCount > 0 && (
                    <span className="text-[10px] text-muted-foreground">({liveRating.reviewCount})</span>
                  )}
                </div>
              </div>
            )}

            <h3 className="font-bold text-foreground text-sm sm:text-base leading-snug line-clamp-2 mb-1.5 group-hover:text-primary transition-colors">
              {displayTitle}
            </h3>

            {displaySnippet && (
              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                {displaySnippet}
              </p>
            )}
          </div>

          {/* Sağ: Fiyat + Aksiyon Butonları (Taşmasız) */}
          <div className="w-full lg:w-44 shrink-0 flex flex-col gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-border/60 lg:pl-4">
            <div className="flex items-baseline justify-between lg:flex-col lg:items-end gap-1">
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-muted-foreground line-through">
                  ₺{product.originalPrice.toFixed(2)}
                </span>
              )}
              <span className="font-extrabold text-lg text-foreground tracking-tight">
                ₺{product.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {addToCartLabel && (
              <Button
                variant="outline"
                className="w-full border-primary/35 text-primary hover:bg-primary hover:text-primary-foreground hover:border-primary rounded-xl text-xs font-bold h-9 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                size="sm"
                onClick={handleAddToCart}
                disabled={isAdding || isOutOfStock}
              >
                {isAdding ? <Loader2 size={13} className="mr-1.5 animate-spin" /> : <ShoppingBag size={13} className="mr-1.5" />}
                <span>{isOutOfStock ? "Tükendi" : isAdding ? addToCartSubmitting : addToCartLabel}</span>
              </Button>
            )}

            <div className="flex items-center justify-end gap-1.5">
              {wishlistAriaLabel && (
                <button
                  type="button"
                  className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border transition-all ${
                    isInWishlist(product.id)
                      ? "bg-rose-50 text-rose-500 border-rose-200"
                      : "bg-card text-muted-foreground border-border hover:text-rose-500"
                  }`}
                  onClick={handleWishlist}
                  aria-label={wishlistAriaLabel}
                  title={wishlistAriaLabel}
                >
                  <Heart size={14} className={isInWishlist(product.id) ? "fill-rose-500" : ""} />
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsQuickViewOpen(true);
                }}
                aria-label="Hızlı Bakış"
                title="Hızlı Bakış"
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border bg-card text-muted-foreground border-border hover:text-foreground transition-all"
              >
                <Eye size={14} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleCompare(product);
                }}
                aria-label="Karşılaştır"
                title={inCompare ? "Karşılaştırmadan çıkar" : "Karşılaştır"}
                className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border transition-all ${
                  inCompare
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-primary"
                }`}
              >
                <Scale size={14} />
              </button>
            </div>
          </div>
        </Link>
        <QuickViewModal
          product={product}
          open={isQuickViewOpen}
          onOpenChange={setIsQuickViewOpen}
        />
      </>
    );
  }

  return (
    <>
    <Link
      to={`/product/${product.id}`}
      className="group relative bg-card rounded-2xl overflow-hidden border border-border/80 transition-all duration-200 hover:shadow-lg hover:border-primary/40 flex flex-col h-full p-3"
    >
      {/* Görsel Sahnesi */}
      <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
        {isOutOfStock ? (
          <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[11px] font-bold text-white bg-slate-600 shadow-xs">
            Tükendi
          </div>
        ) : discountPercent > 0 ? (
          <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white bg-[#E63946] shadow-xs">
            -%{discountPercent}
          </div>
        ) : product.badge && badgeLabel ? (
          <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[11px] font-bold text-primary-foreground bg-primary shadow-xs">
            {badgeLabel}
          </div>
        ) : null}

        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
          {wishlistAriaLabel && (
            <button
              className={`w-8 h-8 flex items-center justify-center rounded-full shadow-sm border transition-all
                ${isInWishlist(product.id)
                  ? "bg-white text-rose-500 border-rose-200"
                  : "bg-white/90 text-muted-foreground border-border/60 hover:text-rose-500 hover:scale-105"}`}
              onClick={handleWishlist}
              aria-label={wishlistAriaLabel}
            >
              <Heart size={14} className={isInWishlist(product.id) ? "fill-rose-500" : ""} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsQuickViewOpen(true);
            }}
            aria-label="Hızlı Bakış"
            title="Hızlı Bakış"
            className="w-8 h-8 flex items-center justify-center rounded-full shadow-sm border bg-white/90 text-muted-foreground border-border/60 hover:text-[#141416] hover:bg-white hover:scale-105 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all"
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(product);
            }}
            aria-label="Karşılaştır"
            title={inCompare ? "Karşılaştırmadan çıkar" : "Karşılaştır"}
            className={`w-8 h-8 flex items-center justify-center rounded-full shadow-sm border transition-all ${
              inCompare
                ? "bg-primary text-primary-foreground border-primary opacity-100"
                : "bg-white/90 text-muted-foreground border-border/60 hover:text-primary hover:bg-white hover:scale-105 opacity-100 md:opacity-0 md:group-hover:opacity-100"
            }`}
          >
            <Scale size={14} />
          </button>
        </div>

        <img
          src={getImageUrl(product.image)}
          alt={displayTitle}
          loading="lazy"
          className={`w-full h-full object-contain p-3 transition-all duration-300 ease-out group-hover:scale-110 ${
            secondaryImage ? "group-hover:opacity-0" : ""
          }`}
        />
        {secondaryImage && (
          <img
            src={getImageUrl(secondaryImage)}
            alt={displayTitle}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-contain p-3 opacity-0 transition-all duration-500 ease-out group-hover:opacity-100 group-hover:scale-110"
          />
        )}
      </div>

      {/* İçerik */}
      <div className="pt-3 px-1.5 pb-1 flex flex-col flex-1">
        {liveRating.rating > 0 || isLowStock || (product.originalPrice && product.originalPrice > product.price) ? (
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5">
              {liveRating.rating > 0 && (
                <div className="inline-flex items-center gap-1 bg-muted/80 px-2 py-0.5 rounded-full">
                  <Star size={11} className="fill-amber-400 text-amber-400" />
                  <span className="text-[11px] font-semibold text-foreground">
                    {liveRating.rating.toFixed(1)}
                  </span>
                  {liveRating.reviewCount > 0 && (
                    <span className="text-[10px] text-muted-foreground">({liveRating.reviewCount})</span>
                  )}
                </div>
              )}
              {isLowStock && (
                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-1.5 py-0.5 rounded-full">
                  Son {product.stock} adet
                </span>
              )}
            </div>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[11px] text-muted-foreground line-through">
                ₺{product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>
        ) : null}

        <h3 className="font-bold text-foreground text-sm leading-snug line-clamp-2 mb-1 group-hover:text-primary transition-colors">
          {displayTitle}
        </h3>

        {displaySnippet && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-3">
            {displaySnippet}
          </p>
        )}

        <div className="mt-auto pt-3 space-y-2.5">
          <div className="flex items-baseline gap-2">
            <span className="font-extrabold text-base sm:text-lg text-foreground tracking-tight">
              ₺{product.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {addToCartLabel && (
            <Button
              variant="outline"
              className="w-full border-primary/35 text-primary hover:bg-primary hover:text-primary-foreground hover:border-primary rounded-xl text-xs font-bold h-9 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              size="sm"
              onClick={handleAddToCart}
              disabled={isAdding || isOutOfStock}
            >
              {isAdding ? <Loader2 size={13} className="mr-1.5 animate-spin" /> : <ShoppingBag size={13} className="mr-1.5" />}
              <span>{isOutOfStock ? "Tükendi" : isAdding ? addToCartSubmitting : addToCartLabel}</span>
            </Button>
          )}
        </div>
      </div>
    </Link>
    <QuickViewModal
      product={product}
      open={isQuickViewOpen}
      onOpenChange={setIsQuickViewOpen}
    />
    </>
  );
};

export default ProductCard;
