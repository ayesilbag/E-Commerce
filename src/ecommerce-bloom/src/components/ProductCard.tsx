import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import type { Product } from "@/types";
import { getImageUrl, PLACEHOLDER_IMAGE } from "@/lib/product-utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Heart, Loader2, ShoppingBag, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { toast } from "sonner";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

interface ProductCardProps {
  product: Product;
  variant?: "default" | "compact";
}

type ProductCardCarouselApi = UseEmblaCarouselType[1];

const ProductCardGallery = ({
  product,
  images,
  onEmblaApiChange,
  onSelectIndex,
}: {
  product: Product;
  images: string[];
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
          alt={product.name}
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
        alt={product.name}
        loading="lazy"
        onError={() => setFailedSrc(images[0])}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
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
              alt={`${product.name} - ${index + 1}`}
              loading={index === 0 ? "lazy" : "eager"}
              draggable={false}
              onError={() => setFailedSrc(image)}
              className="pointer-events-none h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const ProductCard = ({ product, variant = "default" }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const [isAdding, setIsAdding] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [emblaApi, setEmblaApi] = useState<ProductCardCarouselApi>();
  const emblaApiRef = useRef<ProductCardCarouselApi>();
  const productUi = useAppPagesUi()?.product;
  const isCompact = variant === "compact";
  const productUrl = `/product/${product.id}`;

  const addToCartLabel = uiLabel(productUi?.cardAddToCartButton);
  const addToCartSubmitting = uiLabel(productUi?.cardAddToCartSubmitting);
  const saleBadge = uiLabel(productUi?.saleBadge);
  const newBadge = uiLabel(productUi?.newBadge);
  const wishlistAriaLabel = uiLabel(productUi?.cardWishlistAriaLabel);

  const badgeLabel =
    product.badge === "Sale" ? saleBadge : product.badge ? newBadge : undefined;

  const images =
    product.images?.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];

  const hasMultipleImages = images.length > 1;

  const handleProductLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (emblaApiRef.current && !emblaApiRef.current.clickAllowed()) {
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

  const handleAddToCart = async () => {
    if (isAdding) return;
    setIsAdding(true);
    try {
      await addToCart(product);
      if (isAuthenticated && uiLabel(productUi?.cardAddSuccessTitle)) {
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

  const handleWishlist = () => {
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  const galleryNavButtonClass =
    "absolute top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/95 text-foreground/70 shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white hover:text-foreground hover:shadow-md";

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-300 hover:border-border hover:shadow-lg md:rounded-2xl",
        isCompact && "rounded-lg md:rounded-xl"
      )}
    >
      {product.badge && badgeLabel && (
        <div
          className={cn(
            "pointer-events-none absolute left-2 top-2 z-10 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-sm md:left-3 md:top-3 md:px-2 md:py-1 md:text-xs",
            product.badge === "Sale" ? "bg-red-500" : "bg-primary",
            isCompact && "left-1.5 top-1.5 px-1 py-0.5 text-[9px]"
          )}
        >
          {badgeLabel}
        </div>
      )}

      <div className="relative aspect-square overflow-hidden bg-muted/30">
        <Link
          to={productUrl}
          onClick={handleProductLinkClick}
          className="block h-full"
          aria-label={product.name}
        >
          <ProductCardGallery
            product={product}
            images={images}
            onEmblaApiChange={handleEmblaApiChange}
            onSelectIndex={setSelectedImageIndex}
          />
        </Link>

        {wishlistAriaLabel && (
          <button
            type="button"
            className={cn(
              "absolute right-2 top-2 z-30 flex items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-105",
              isCompact ? "h-6 w-6" : "h-8 w-8",
              isInWishlist(product.id)
                ? "border-red-200 bg-white/95 text-red-500"
                : "border-white/60 bg-white/90 text-muted-foreground hover:text-red-400"
            )}
            onClick={handleWishlist}
            aria-label={wishlistAriaLabel}
          >
            <Heart size={14} className={isInWishlist(product.id) ? "fill-red-500" : ""} />
          </button>
        )}

        {hasMultipleImages && (
          <>
            {canScrollPrev && (
              <button
                type="button"
                aria-label={`${product.name} — önceki görsel`}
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
                aria-label={`${product.name} — sonraki görsel`}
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
              <div className="bg-gradient-to-t from-black/40 via-black/15 to-transparent px-3 pb-2.5 pt-8">
                <div className="pointer-events-auto flex items-center justify-center gap-1.5">
                  {images.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      aria-label={`${product.name} görsel ${index + 1}`}
                      aria-current={selectedImageIndex === index ? "true" : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        scrollToImage(index);
                      }}
                      className={cn(
                        "rounded-full transition-all duration-300",
                        selectedImageIndex === index
                          ? "h-1.5 w-5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                          : "h-1.5 w-1.5 bg-white/50 hover:bg-white/80"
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
          className="flex flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
        >
          {!isCompact && (
            <div className="mb-1.5 flex items-center md:mb-2">
              <div className="flex items-center">
                {Array(5)
                  .fill(0)
                  .map((_, i) => (
                    <Star
                      key={i}
                      size={10}
                      className={
                        i < Math.round(product.rating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground/40"
                      }
                    />
                  ))}
              </div>
              <span className="ml-1 text-[11px] text-muted-foreground">({product.rating})</span>
            </div>
          )}

          <h3
            className={cn(
              "mb-1 font-medium text-foreground line-clamp-2",
              isCompact ? "text-xs leading-snug" : "text-sm leading-snug md:line-clamp-1"
            )}
          >
            {product.name}
          </h3>

          {!isCompact && (
            <p className="mb-2 flex-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
              {product.description}
            </p>
          )}

          <div className={cn("flex items-baseline gap-1.5", isCompact && "mt-1")}>
            <span className={cn("font-bold tabular-nums text-foreground", isCompact ? "text-xs" : "text-sm")}>
              ₺{product.price.toFixed(2)}
            </span>
            {product.originalPrice && (
              <span className="text-[10px] text-muted-foreground line-through tabular-nums md:text-xs">
                ₺{product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>
        </Link>

        {addToCartLabel && !isCompact && (
          <>
            <div className="mt-2.5 hidden overflow-hidden transition-all duration-300 md:block md:max-h-0 md:opacity-0 md:group-hover:max-h-12 md:group-hover:opacity-100">
              <Button
                type="button"
                className="btn-gradient h-9 w-full rounded-xl text-xs font-semibold shadow-sm"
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
              className="btn-gradient mt-2.5 h-9 w-full rounded-xl text-xs font-semibold shadow-sm md:hidden"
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
        )}
      </div>
    </article>
  );
};

export default ProductCard;
