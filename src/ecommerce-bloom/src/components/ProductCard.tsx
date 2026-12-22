import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import type { Product } from "@/types";
import { cleanProductSnippet, cleanProductTitle, getImageUrl, PLACEHOLDER_IMAGE } from "@/lib/product-utils";
import { buildProductWhatsAppHref, buildTelHref } from "@/lib/product-inquiry";
import { getProductReviews } from "@/services/products.service";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Eye, Heart, Loader2, MessageCircle, Scale, ShoppingBag, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCompare } from "@/contexts/CompareContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { toast } from "sonner";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import QuickViewModal from "./QuickViewModal";

interface ProductCardProps {
  product: Product;
  variant?: "default" | "compact";
  layout?: "grid" | "list";
}

type ProductCardCarouselApi = UseEmblaCarouselType[1];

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

const formatTry = (value: number) =>
  `₺${value.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ProductCardGallery = ({
  product,
  images,
  alt,
  onEmblaApiChange,
  onSelectIndex,
}: {
  product: Product;
  images: string[];
  alt: string;
  onEmblaApiChange?: (api: ProductCardCarouselApi | undefined) => void;
  onSelectIndex?: (index: number) => void;
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasMultiple = images.length > 1;
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: "start" });

  const resolveSrc = (src: string) =>
    failedSrc === src ? PLACEHOLDER_IMAGE : getImageUrl(src);

  useEffect(() => {
    onEmblaApiChange?.(hasMultiple ? emblaApi : undefined);
    return () => onEmblaApiChange?.(undefined);
  }, [emblaApi, hasMultiple, onEmblaApiChange]);

  useEffect(() => {
    if (!emblaApi || !hasMultiple) return;

    const onSelect = () => onSelectIndex?.(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    onSelect();

    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, hasMultiple, onSelectIndex]);

  if (images.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted/50">
        <img
          src={PLACEHOLDER_IMAGE}
          alt={alt || product.name}
          className="h-16 w-16 object-contain opacity-40"
        />
      </div>
    );
  }

  if (!hasMultiple) {
    const src = resolveSrc(images[0]);
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailedSrc(images[0])}
        className="h-full w-full object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-105"
      />
    );
  }

  return (
    <div ref={emblaRef} className="h-full overflow-hidden">
      <div className="flex h-full">
        {images.map((image, index) => (
          <div key={`${product.id}-${index}`} className="h-full min-w-0 shrink-0 grow-0 basis-full">
            <img
              src={resolveSrc(image)}
              alt={`${alt} - ${index + 1}`}
              loading={index === 0 ? "lazy" : "eager"}
              draggable={false}
              onError={() => setFailedSrc(image)}
              className="pointer-events-none h-full w-full select-none object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-105"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const ProductCard = ({ product, variant = "default", layout = "grid" }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { toggleCompare, isInCompare } = useCompare();
  const siteSettings = useSiteSettings();
  const inCompare = isInCompare(product.id);
  const [isAdding, setIsAdding] = useState(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [emblaApi, setEmblaApi] = useState<ProductCardCarouselApi>();
  const emblaApiRef = useRef<ProductCardCarouselApi>();
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const [liveRating, setLiveRating] = useState<RatingSummary>(() => {
    if (product.rating > 0) {
      return { rating: product.rating, reviewCount: product.reviewCount || 0 };
    }
    return ratingCache.get(product.id) ?? { rating: 0, reviewCount: 0 };
  });
  const productUi = useAppPagesUi()?.product;
  const isCompact = variant === "compact";
  const productUrl = `/product/${product.id}`;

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
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const primaryPhone = siteSettings.phones?.[0];
  const inquiryHref =
    buildProductWhatsAppHref(primaryPhone, displayTitle, siteSettings.siteName) ??
    buildTelHref(primaryPhone) ??
    "/contact";

  const handleInquiryClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inquiryHref.startsWith("http")) {
      window.open(inquiryHref, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = inquiryHref;
    }
  };

  const images =
    product.images?.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];

  const hasMultipleImages = images.length > 1;

  const handleProductLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
      e.preventDefault();
    }
  };

  const handleEmblaApiChange = useCallback((api: ProductCardCarouselApi | undefined) => {
    emblaApiRef.current = api;
    setEmblaApi(api);
  }, []);

  useEffect(() => {
    if (!emblaApi) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }

    const updateScrollState = () => {
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
    };

    updateScrollState();
    emblaApi.on("select", updateScrollState);
    emblaApi.on("reInit", updateScrollState);

    return () => {
      emblaApi.off("select", updateScrollState);
      emblaApi.off("reInit", updateScrollState);
    };
  }, [emblaApi]);

  const scrollToImage = useCallback((index: number) => {
    emblaApiRef.current?.scrollTo(index);
    setSelectedImageIndex(index);
  }, []);

  const scrollPrevImage = useCallback(() => {
    emblaApiRef.current?.scrollPrev();
  }, []);

  const scrollNextImage = useCallback(() => {
    emblaApiRef.current?.scrollNext();
  }, []);

  const handleAddToCart = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (isAdding || isOutOfStock) return;
    setIsAdding(true);
    try {
      await addToCart(product);
      if (isAuthenticated && uiLabel(productUi?.cardAddSuccessTitle)) {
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

  const handleWishlist = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  const openQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQuickViewOpen(true);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product);
  };

  const galleryNavButtonClass =
    "absolute top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/95 text-foreground/70 shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white hover:text-foreground hover:shadow-md";

  const cornerBadge = isOutOfStock ? (
    <div className="pointer-events-none absolute left-2 top-2 z-10 rounded-md bg-slate-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm md:left-3 md:top-3 md:px-2 md:py-1 md:text-xs">
      Tükendi
    </div>
  ) : discountPercent > 0 ? (
    <div className="pointer-events-none absolute left-2 top-2 z-10 rounded-md bg-[#E63946] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm md:left-3 md:top-3 md:px-2 md:py-1 md:text-xs">
      -%{discountPercent}
    </div>
  ) : product.badge && badgeLabel ? (
    <div
      className={cn(
        "pointer-events-none absolute left-2 top-2 z-10 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-sm md:left-3 md:top-3 md:px-2 md:py-1 md:text-xs",
        product.badge === "Sale" ? "bg-red-500" : "bg-primary",
        isCompact && "left-1.5 top-1.5 px-1 py-0.5 text-[9px]"
      )}
    >
      {badgeLabel}
    </div>
  ) : null;

  if (layout === "list") {
    return (
      <>
        <Link
          to={productUrl}
          className="group relative flex w-full min-w-0 flex-col items-stretch gap-4 overflow-hidden rounded-2xl border border-border/80 bg-card p-3 transition-all duration-200 hover:border-primary/40 hover:shadow-md sm:p-4 lg:flex-row lg:items-center"
        >
          <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl border border-border/40 bg-white lg:h-36 lg:w-36">
            {cornerBadge}
            <img
              src={getImageUrl(product.image)}
              alt={displayTitle}
              loading="lazy"
              className="h-full w-full object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-105"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center">
            {liveRating.rating > 0 && (
              <div className="mb-1.5 flex items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5">
                  <Star size={11} className="fill-amber-400 text-amber-400" />
                  <span className="text-[11px] font-semibold text-foreground">
                    {liveRating.rating.toFixed(1)}
                  </span>
                  {liveRating.reviewCount > 0 && (
                    <span className="text-[10px] text-muted-foreground">({liveRating.reviewCount})</span>
                  )}
                </div>
                {isLowStock && (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    Son {product.stock} adet
                  </span>
                )}
              </div>
            )}

            <h3 className="mb-1.5 line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
              {displayTitle}
            </h3>

            {displaySnippet && (
              <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {displaySnippet}
              </p>
            )}
          </div>

          <div className="flex w-full shrink-0 flex-col gap-2.5 border-t border-border/60 pt-3 lg:w-44 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
            <div className="flex items-baseline justify-between gap-1 lg:flex-col lg:items-end">
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatTry(product.originalPrice)}
                </span>
              )}
              <span className="text-lg font-extrabold tracking-tight text-foreground">
                {formatTry(product.price)}
              </span>
            </div>

            {isOutOfStock ? (
              <Button
                type="button"
                className="h-9 w-full rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold shadow-sm transition-all"
                size="sm"
                onClick={handleInquiryClick}
              >
                <MessageCircle size={13} className="mr-1.5 shrink-0" />
                <span>Ürün İçin Bilgi Al</span>
              </Button>
            ) : (
              addToCartLabel && (
                <Button
                  variant="outline"
                  className="h-9 w-full rounded-xl border-primary/35 text-xs font-bold text-primary transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
                  size="sm"
                  onClick={handleAddToCart}
                  disabled={isAdding}
                >
                  {isAdding ? <Loader2 size={13} className="mr-1.5 animate-spin" /> : <ShoppingBag size={13} className="mr-1.5" />}
                  <span>{isAdding ? addToCartSubmitting : addToCartLabel}</span>
                </Button>
              )
            )}

            <div className="flex items-center justify-end gap-1.5">
              {wishlistAriaLabel && (
                <button
                  type="button"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all ${
                    isInWishlist(product.id)
                      ? "border-rose-200 bg-rose-50 text-rose-500"
                      : "border-border bg-card text-muted-foreground hover:text-rose-500"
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
                onClick={openQuickView}
                aria-label="Hızlı Bakış"
                title="Hızlı Bakış"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:text-foreground"
              >
                <Eye size={14} />
              </button>
              <button
                type="button"
                onClick={handleCompare}
                aria-label="Karşılaştır"
                title={inCompare ? "Karşılaştırmadan çıkar" : "Karşılaştır"}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all ${
                  inCompare
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-primary"
                }`}
              >
                <Scale size={14} />
              </button>
            </div>
          </div>
        </Link>
        <QuickViewModal product={product} open={isQuickViewOpen} onOpenChange={setIsQuickViewOpen} />
      </>
    );
  }

  return (
    <>
      <article
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-300 hover:border-border hover:shadow-lg md:rounded-2xl",
          isCompact && "rounded-lg md:rounded-xl"
        )}
      >
        {cornerBadge}

        <div className="relative aspect-square overflow-hidden bg-white">
          <Link
            to={productUrl}
            onPointerDown={(e) => {
              pointerStart.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={handleProductLinkClick}
            className="block h-full"
            aria-label={displayTitle}
          >
            <ProductCardGallery
              product={product}
              images={images}
              alt={displayTitle}
              onEmblaApiChange={handleEmblaApiChange}
              onSelectIndex={setSelectedImageIndex}
            />
          </Link>

          <div className={cn("absolute right-2 top-2 z-30 flex flex-col gap-1.5", isCompact && "right-1.5 top-1.5 gap-1")}>
            {wishlistAriaLabel && (
              <button
                type="button"
                className={cn(
                  "flex items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-105",
                  isCompact ? "h-6 w-6" : "h-8 w-8",
                  isInWishlist(product.id)
                    ? "border-rose-200 bg-white/95 text-rose-500"
                    : "border-white/60 bg-white/90 text-muted-foreground hover:text-rose-400"
                )}
                onClick={handleWishlist}
                aria-label={wishlistAriaLabel}
              >
                <Heart size={14} className={isInWishlist(product.id) ? "fill-rose-500" : ""} />
              </button>
            )}
            <button
              type="button"
              onClick={openQuickView}
              aria-label="Hızlı Bakış"
              title="Hızlı Bakış"
              className={cn(
                "flex items-center justify-center rounded-full border border-white/60 bg-white/90 text-muted-foreground shadow-sm backdrop-blur-sm transition-all hover:scale-105 hover:bg-white hover:text-foreground",
                isCompact ? "h-6 w-6" : "h-8 w-8 opacity-100 md:opacity-0 md:group-hover:opacity-100"
              )}
            >
              <Eye size={14} />
            </button>
            <button
              type="button"
              onClick={handleCompare}
              aria-label="Karşılaştır"
              title={inCompare ? "Karşılaştırmadan çıkar" : "Karşılaştır"}
              className={cn(
                "flex items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all",
                isCompact ? "h-6 w-6" : "h-8 w-8",
                inCompare
                  ? "border-primary bg-primary text-primary-foreground opacity-100"
                  : "border-white/60 bg-white/90 text-muted-foreground hover:scale-105 hover:bg-white hover:text-primary opacity-100 md:opacity-0 md:group-hover:opacity-100"
              )}
            >
              <Scale size={14} />
            </button>
          </div>

          {hasMultipleImages && (
            <>
              {canScrollPrev && (
                <button
                  type="button"
                  aria-label={`${displayTitle} — önceki görsel`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    scrollPrevImage();
                  }}
                  className={cn(galleryNavButtonClass, "left-2")}
                >
                  <ChevronLeft size={15} strokeWidth={2.5} />
                </button>
              )}
              {canScrollNext && (
                <button
                  type="button"
                  aria-label={`${displayTitle} — sonraki görsel`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    scrollNextImage();
                  }}
                  className={cn(galleryNavButtonClass, "right-2")}
                >
                  <ChevronRight size={15} strokeWidth={2.5} />
                </button>
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
                <div className="px-3 pb-2 pt-2">
                  <div className="pointer-events-auto flex items-center justify-center gap-1.5">
                    {images.map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        aria-label={`${displayTitle} görsel ${index + 1}`}
                        aria-current={selectedImageIndex === index ? "true" : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          scrollToImage(index);
                        }}
                        className={cn(
                          "rounded-full transition-all duration-300",
                          selectedImageIndex === index
                            ? "h-1.5 w-4 bg-primary"
                            : "h-1.5 w-1.5 bg-foreground/20 hover:bg-foreground/45"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className={cn("flex flex-1 flex-col", isCompact ? "p-2" : "p-3 md:p-4")}>
          <Link
            to={productUrl}
            className="flex flex-1 flex-col rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {!isCompact && (liveRating.rating > 0 || isLowStock) && (
              <div className="mb-1.5 flex items-center gap-1.5 md:mb-2">
                {liveRating.rating > 0 && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5">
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
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    Son {product.stock} adet
                  </span>
                )}
              </div>
            )}

            <h3
              className={cn(
                "mb-1 line-clamp-2 font-medium text-foreground",
                isCompact ? "text-xs leading-snug" : "text-sm font-bold leading-snug group-hover:text-primary"
              )}
            >
              {displayTitle}
            </h3>

            {!isCompact && displaySnippet && (
              <p className="mb-2 flex-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                {displaySnippet}
              </p>
            )}

            <div className={cn("flex items-baseline gap-1.5", isCompact && "mt-1")}>
              <span className={cn("font-bold tabular-nums text-foreground", isCompact ? "text-xs" : "text-sm md:text-base")}>
                {formatTry(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-[10px] text-muted-foreground line-through tabular-nums md:text-xs">
                  {formatTry(product.originalPrice)}
                </span>
              )}
            </div>
          </Link>

          {!isCompact && isOutOfStock ? (
            <>
              <div className="mt-2.5 hidden overflow-hidden transition-all duration-300 md:block md:max-h-0 md:opacity-0 md:group-hover:max-h-12 md:group-hover:opacity-100">
                <Button
                  type="button"
                  className="h-9 w-full rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold shadow-sm"
                  size="sm"
                  onClick={handleInquiryClick}
                >
                  <MessageCircle className="mr-1.5 shrink-0" size={14} />
                  Ürün İçin Bilgi Al
                </Button>
              </div>

              <Button
                type="button"
                className="mt-2.5 h-9 w-full rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold shadow-sm md:hidden"
                size="sm"
                onClick={handleInquiryClick}
              >
                <MessageCircle className="mr-1.5 shrink-0" size={14} />
                Ürün İçin Bilgi Al
              </Button>
            </>
          ) : (
            addToCartLabel && !isCompact && (
              <>
                <div className="mt-2.5 hidden overflow-hidden transition-all duration-300 md:block md:max-h-0 md:opacity-0 md:group-hover:max-h-12 md:group-hover:opacity-100">
                  <Button
                    type="button"
                    className="btn-gradient h-9 w-full rounded-xl text-xs font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                    size="sm"
                    onClick={handleAddToCart}
                    disabled={isAdding}
                  >
                    {isAdding ? (
                      <Loader2 size={14} className="mr-1.5 animate-spin" />
                    ) : (
                      <ShoppingBag className="mr-1.5" size={14} />
                    )}
                    {isAdding ? addToCartSubmitting : addToCartLabel}
                  </Button>
                </div>

                <Button
                  type="button"
                  className="btn-gradient mt-2.5 h-9 w-full rounded-xl text-xs font-semibold shadow-sm md:hidden disabled:cursor-not-allowed disabled:opacity-60"
                  size="sm"
                  onClick={handleAddToCart}
                  disabled={isAdding}
                >
                  {isAdding ? (
                    <Loader2 size={14} className="mr-1.5 animate-spin" />
                  ) : (
                    <ShoppingBag className="mr-1.5" size={14} />
                  )}
                  {isAdding ? addToCartSubmitting : addToCartLabel}
                </Button>
              </>
            )
          )}
        </div>
      </article>
      <QuickViewModal product={product} open={isQuickViewOpen} onOpenChange={setIsQuickViewOpen} />
    </>
  );
};

export default ProductCard;
