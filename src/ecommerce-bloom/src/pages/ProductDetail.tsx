import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { applyDynamicPageSeo } from "@/lib/apply-page-seo";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ProductCard from "@/components/ProductCard";
import ImageLightbox from "@/components/ImageLightbox";
import RecentlyViewedSection from "@/components/RecentlyViewedSection";
import { ProductDetailSkeleton } from "@/components/PageSkeletons";
import { recordRecentlyViewed } from "@/lib/recently-viewed";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useWishlist } from "@/contexts/WishlistContext";
import { createReview, getProduct, getProductReviews, getProducts } from "@/services/products.service";
import { cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { formatCategoryName, toSeoSlug } from "@/lib/category-utils";
import type { Product, Review } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import {
  Check,
  ChevronRight,
  Heart,  MessageCircle,
  ShieldCheck,
  RotateCcw,

  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Star,
  Truck,
  Package,
  CreditCard,
  Shield,
  ZoomIn,
  Maximize2
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const productUi = useAppPagesUi()?.product;
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(1);
  const ZOOM_LEVELS = [1.5, 2.25, 3.2] as const;
  const [selectedImage, setSelectedImage] = useState(0);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [zoomLevelIndex, setZoomLevelIndex] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const currentZoomScale = isImageZoomed ? ZOOM_LEVELS[zoomLevelIndex] : 1;
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");

  const settings = useSiteSettings();

  useEffect(() => {
    if (!product) return;
    applyDynamicPageSeo(settings, `/product/${product.id}`, {
      title: `${product.name} | ${settings.siteName || settings.name}`,
      description: product.description,
      ogImage: product.image,
    });
  }, [product, settings]);

  useEffect(() => {
    const fetchProductData = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!id) {
          setError(uiLabel(productUi?.notFoundIdError) ?? null);
          return;
        }

        const productData = await getProduct(id);
        if (productData && !productData.images?.length && productData.image) {
          productData.images = [productData.image];
        }
        setProduct(productData);
        recordRecentlyViewed(productData);

        if (productData.variants?.length) {
          const firstVariant = productData.variants[0];
          if (firstVariant.size) setSelectedSize(firstVariant.size);
          if (firstVariant.color) setSelectedColor(firstVariant.color);
        }

        const reviewsData = await getProductReviews(id, { page: 1, limit: 10 });
        setReviews(reviewsData.items);
        if (reviewsData.items.length > 0 && (!productData.rating || productData.rating <= 0)) {
          const avg =
            reviewsData.items.reduce((sum, r) => sum + r.rating, 0) / reviewsData.items.length;
          setProduct((prev) =>
            prev ? { ...prev, rating: Number(avg.toFixed(1)), reviewCount: reviewsData.items.length } : prev
          );
        }

        const similarData = await getProducts({
          category: productData.category,
          limit: 4,
          page: 1
        });
        setSimilarProducts(similarData.items.filter((p: Product) => p.id !== id).slice(0, 4));

      } catch (err) {
        setError(err instanceof Error ? err.message : uiLabel(productUi?.loadError) ?? null);
        console.error("Error fetching product:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProductData();
  }, [id, productUi?.notFoundIdError, productUi?.loadError]);

  useEffect(() => {
    if (product) {
      setIsFavorite(isInWishlist(product.id));
    }
  }, [product?.id, isInWishlist]);

  const loadingLabel = uiLabel(productUi?.loadingLabel);
  const notFoundTitle = uiLabel(productUi?.notFoundTitle);
  const backToShopButton = uiLabel(productUi?.backToShopButton);
  const breadcrumbHome = uiLabel(productUi?.breadcrumbHome);
  const breadcrumbShop = uiLabel(productUi?.breadcrumbShop);
  const saleBadge = uiLabel(productUi?.saleBadge);
  const newBadge = uiLabel(productUi?.newBadge);
  const reviewsLabel = uiLabel(productUi?.reviewsLabel);
  const discountBadge = uiLabel(productUi?.discountBadge);
  const colorLabel = uiLabel(productUi?.colorLabel);
  const colorPlaceholder = uiLabel(productUi?.colorPlaceholder);
  const sizeLabel = uiLabel(productUi?.sizeLabel);
  const sizePlaceholder = uiLabel(productUi?.sizePlaceholder);
  const quantityLabel = uiLabel(productUi?.quantityLabel);
  const addToCartButton = uiLabel(productUi?.addToCartButton);
  const removeFromWishlistButton = uiLabel(productUi?.removeFromWishlistButton);
  const addToWishlistButton = uiLabel(productUi?.addToWishlistButton);
  const shareButtonTitle = uiLabel(productUi?.shareButtonTitle);
  const inStockTitle = uiLabel(productUi?.inStockTitle);
  const outOfStockStatusTitle = uiLabel(productUi?.outOfStockStatusTitle);
  const stockCountLabel = uiLabel(productUi?.stockCountLabel);
  const fastDeliveryTitle = uiLabel(productUi?.fastDeliveryTitle);
  const fastDeliveryDescription = uiLabel(productUi?.fastDeliveryDescription);
  const paymentOptionsTitle = uiLabel(productUi?.paymentOptionsTitle);
  const paymentOptionsDescription = uiLabel(productUi?.paymentOptionsDescription);
  const warrantyTitle = uiLabel(productUi?.warrantyTitle);
  const warrantyDescription = uiLabel(productUi?.warrantyDescription);
  const tagsSectionTitle = uiLabel(productUi?.tagsSectionTitle);
  const tabDescription = uiLabel(productUi?.tabDescription);
  const tabSpecs = uiLabel(productUi?.tabSpecs);
  const tabReviews = uiLabel(productUi?.tabReviews);
  const descriptionHeading = uiLabel(productUi?.descriptionHeading);
  const emptyDescription = uiLabel(productUi?.emptyDescription);
  const specsHeading = uiLabel(productUi?.specsHeading);
  const emptySpecs = uiLabel(productUi?.emptySpecs);
  const reviewsHeading = uiLabel(productUi?.reviewsHeading);
  const reviewsSummary = uiLabel(productUi?.reviewsSummary);
  const writeReviewButton = uiLabel(productUi?.writeReviewButton);
  const similarProductsTitle = uiLabel(productUi?.similarProductsTitle);
  const viewAllLink = uiLabel(productUi?.viewAllLink);
  const categorySpecLabel = uiLabel(productUi?.categorySpecLabel);
  const stockSpecSuffix = uiLabel(productUi?.stockSpecSuffix);
  const outOfStockTitle = uiLabel(productUi?.outOfStockTitle);
  const outOfStockDescription = uiLabel(productUi?.outOfStockDescription);
  const addedToCartTitle = uiLabel(productUi?.addedToCartTitle);
  const addedToCartDescription = uiLabel(productUi?.addedToCartDescription);
  const shareCopiedToast = uiLabel(productUi?.shareCopiedToast);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-16">
          <div className="text-center">
            <div className="w-screen max-w-full text-left">
              <ProductDetailSkeleton />
            </div>
            {loadingLabel && (
              <p className="text-muted-foreground">{loadingLabel}</p>
            )}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-16">
          <div className="text-center">
            {(error || notFoundTitle) && (
              <p className="text-red-600 mb-4">{error || notFoundTitle}</p>
            )}
            {backToShopButton && (
              <Link to="/shop">
                <Button className="btn-gradient">{backToShopButton}</Button>
              </Link>
            )}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const specifications = product.specifications?.length
    ? product.specifications
    : [
        ...(categorySpecLabel ? [{ name: categorySpecLabel, value: product.category }] : []),
        ...(stockSpecSuffix ? [{ name: stockSpecSuffix, value: `${product.stock ?? 0}` }] : []),
      ];

  const availableSizes = [...new Set(product.variants?.map((v) => v.size).filter(Boolean) as string[])];
  const availableColors = [...new Set(product.variants?.map((v) => v.color).filter(Boolean) as string[])];

  const selectedVariant = product.variants?.find(
    (v) => (!selectedSize || v.size === selectedSize) && (!selectedColor || v.color === selectedColor)
  );
  const effectiveStock = selectedVariant?.stock ?? product.stock ?? 0;

  const incrementQuantity = () => {
    if (effectiveStock > 0 && quantity < effectiveStock) setQuantity((q) => q + 1);
  };

  const decrementQuantity = () => {
    if (quantity > 1) setQuantity((q) => q - 1);
  };

  const handleAddToCart = () => {
    if (effectiveStock <= 0) {
      if (outOfStockTitle) {
        toast.error(outOfStockTitle, {
          description: outOfStockDescription,
        });
      }
      return;
    }
    addToCart({ ...product, selectedSize, selectedColor } as Product & { selectedSize: string; selectedColor: string }, quantity);
    if (addedToCartTitle) {
      const description = addedToCartDescription
        ?.replace("{quantity}", String(quantity))
        .replace("{name}", product.name);
      toast.success(addedToCartTitle, { description });
    }
  };

  const handleAddToWishlist = () => {
    if (isFavorite) {
      removeFromWishlist(product.id);
      setIsFavorite(false);
    } else {
      addToWishlist(product);
      setIsFavorite(true);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url: window.location.href });
      } catch {}
    } else {
      await navigator.clipboard.writeText(window.location.href);
      if (shareCopiedToast) {
        toast.success(shareCopiedToast);
      }
    }
  };

  const badgeLabel = product.badge === 'Sale' ? saleBadge : product.badge ? newBadge : undefined;
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        {(breadcrumbHome || breadcrumbShop) && (
          <div className="bg-card pt-4 xs:pt-6 sm:pt-8 pb-2 xs:pb-3 sm:pb-4 border-b">
            <div className="container-custom px-2 xs:px-4 sm:px-6">
              <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 text-xs overflow-x-auto pb-1">
                {breadcrumbHome && (
                  <>
                    <Link to="/" className="text-muted-foreground hover:text-primary transition-colors whitespace-nowrap">{breadcrumbHome}</Link>
                    <ChevronRight size={12} className="xs:size-[14px] md:size-[16px] text-muted-foreground/50 flex-shrink-0" />
                  </>
                )}
                {breadcrumbShop && (
                  <>
                    <Link to="/shop" className="text-muted-foreground hover:text-primary transition-colors whitespace-nowrap">{breadcrumbShop}</Link>
                    <ChevronRight size={12} className="xs:size-[14px] md:size-[16px] text-muted-foreground/50 flex-shrink-0" />
                  </>
                )}
                <Link to={`/category/${toSeoSlug(product.category)}`} className="text-muted-foreground hover:text-primary transition-colors whitespace-nowrap">{formatCategoryName(product.category)}</Link>
                <ChevronRight size={12} className="xs:size-[14px] md:size-[16px] text-muted-foreground/50 flex-shrink-0" />
                <span className="text-muted-foreground font-medium line-clamp-1">{cleanProductTitle(product.name)}</span>
              </div>
            </div>
          </div>
        )}

        <section className="py-4 xs:py-6 sm:py-8 md:py-12">
          <div className="container-custom px-2 xs:px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
              <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-3 sm:space-y-4">
                <div
                  className={`aspect-square overflow-hidden rounded-lg xs:rounded-lg sm:rounded-xl md:rounded-xl border border-border bg-muted/50 relative select-none ${
                    isImageZoomed && zoomLevelIndex === ZOOM_LEVELS.length - 1
                      ? "cursor-zoom-out"
                      : "cursor-zoom-in"
                  }`}
                  onMouseEnter={() => setIsImageZoomed(true)}
                  onMouseLeave={() => {
                    setIsImageZoomed(false);
                    setZoomLevelIndex(0);
                    setZoomOrigin({ x: 50, y: 50 });
                  }}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    setZoomOrigin({ x, y });
                  }}
                  onClick={() => {
                    setIsImageZoomed(true);
                    setZoomLevelIndex((prev) => (prev + 1) % ZOOM_LEVELS.length);
                  }}
                >
                  <img
                    src={getImageUrl(product.images[selectedImage])}
                    alt={product.name}
                    style={{
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                      transform: `scale(${currentZoomScale})`,
                    }}
                    className="w-full h-full object-contain bg-white p-3 transition-transform duration-300 ease-out"
                  />
                  {badgeLabel && (
                    <div className="absolute top-2 xs:top-2 sm:top-3 md:top-4 left-2 xs:left-2 sm:left-3 md:left-4 bg-red-500 text-white px-1.5 xs:px-2 sm:px-2 md:px-3 py-0.5 md:py-1 rounded-full text-xs font-medium">
                      {badgeLabel}
                    </div>
                  )}
                  <div
                    className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1 rounded-full bg-background/85 backdrop-blur-md border border-border/80 px-2 py-1 shadow-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ZoomIn className="w-3.5 h-3.5 text-muted-foreground mr-0.5" />
                    {ZOOM_LEVELS.map((level, idx) => {
                      const active = isImageZoomed && zoomLevelIndex === idx;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => {
                            setIsImageZoomed(true);
                            setZoomLevelIndex(idx);
                          }}
                          className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                            active
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted"
                          }`}
                        >
                          {idx + 1}x
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsLightboxOpen(true);
                    }}
                    aria-label="Tam ekran galeri"
                    title="Tam ekran görüntüle"
                    className="absolute bottom-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-background/85 backdrop-blur-md border border-border/80 text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary flex items-center justify-center shadow-sm transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="absolute top-2 xs:top-2 sm:top-3 md:top-4 right-2 xs:right-2 sm:right-3 md:right-4 bg-card rounded-full p-1 xs:p-1 sm:p-1.5 md:p-2 shadow-md">
                    <Package className="w-2.5 h-2.5 xs:w-3 xs:h-3 md:w-4 md:h-4 text-green-600" />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1 xs:gap-1.5 sm:gap-2 md:gap-2">
                  {product.images.map((image, index) => (
                    <button
                      key={index}
                      className={`aspect-square cursor-pointer border rounded-md overflow-hidden transition-all text-xs xs:text-sm ${
                        selectedImage === index ? 'ring-2 ring-primary' : 'opacity-70 hover:opacity-100'
                      }`}
                      onClick={() => {
                        setSelectedImage(index);
                        setZoomLevelIndex(0);
                      }}
                    >
                      <img
                        src={getImageUrl(image)}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out hover:scale-110"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="mb-2 xs:mb-3 sm:mb-4 md:mb-4">
                  <span className="inline-flex items-center px-3 py-1 bg-primary/12 text-primary text-xs font-bold rounded-full tracking-wide">
                    {product.category}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight leading-tight mb-3 sm:mb-4">
                  {product.name}
                </h1>

                <div className="flex items-center gap-2 xs:gap-2 sm:gap-3 md:gap-4 mb-3 xs:mb-4 sm:mb-6 pb-3 xs:pb-4 sm:pb-6 border-b">
                  <div className="flex items-center gap-0.5 xs:gap-1">
                    {Array(5).fill(0).map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className="xs:size-[14px] md:size-[16px]"
                        style={{
                          fill: i < Math.round(product.rating) ? '#FBBF24' : 'none',
                          color: i < Math.round(product.rating) ? '#FBBF24' : '#D1D5DB'
                        }}
                      />
                    ))}
                  </div>
                  {reviewsLabel && (
                    <span className="text-xs text-muted-foreground">
                      {product.rating} · {reviews.length} {reviewsLabel}
                    </span>
                  )}
                </div>

                <div className="mb-3 xs:mb-4 sm:mb-6 md:mb-6">
                  <div className="flex items-baseline gap-1 xs:gap-2 md:gap-3 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">₺{product.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    {product.originalPrice && (
                      <>
                        <span className="text-xs text-muted-foreground line-through">
                          ₺{product.originalPrice.toFixed(0)}
                        </span>
                        {discountBadge && (
                          <span className="bg-[#E63946] text-white text-xs px-2.5 py-1 rounded-full font-bold">
                            {discountPercent}% {discountBadge}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {availableColors.length > 0 && colorLabel && (
                  <div className="mb-3 xs:mb-4 sm:mb-6 md:mb-6 pb-3 xs:pb-4 sm:pb-6 border-b">
                    <p className="font-medium text-foreground mb-1.5 xs:mb-2 sm:mb-3 md:mb-3 text-xs">
                      {colorLabel}: <span className="text-primary">{selectedColor || colorPlaceholder}</span>
                    </p>
                    <div className="flex gap-1.5 xs:gap-2 sm:gap-3 md:gap-3 flex-wrap">
                      {availableColors.map((color) => (
                        <button
                          key={color}
                          onClick={() => setSelectedColor(color)}
                          title={color}
                          className={`px-2 py-1 border rounded text-xs font-medium transition-all ${
                            selectedColor === color
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border text-foreground hover:border-primary/40'
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {availableSizes.length > 0 && sizeLabel && (
                  <div className="mb-4 xs:mb-4 sm:mb-6 md:mb-6">
                    <p className="font-medium text-foreground mb-1.5 xs:mb-2 sm:mb-3 md:mb-3 text-xs">
                      {sizeLabel}: <span className="text-primary">{selectedSize || sizePlaceholder}</span>
                    </p>
                    <div className="flex gap-1 xs:gap-1.5 sm:gap-2 md:gap-2 flex-wrap">
                      {availableSizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
                          className={`px-2 xs:px-3 sm:px-4 md:px-4 py-1 xs:py-1.5 md:py-2 border rounded font-medium transition-all text-xs ${
                            selectedSize === size
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border text-foreground hover:border-primary/40'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quantityLabel && (
                  <div className="mb-4 xs:mb-4 sm:mb-6 md:mb-6">
                    <p className="font-medium text-foreground mb-1.5 xs:mb-2 sm:mb-3 md:mb-3 text-xs">{quantityLabel}</p>
                    <div className="flex items-center border rounded-lg w-fit">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={decrementQuantity}
                        disabled={quantity <= 1}
                        className="h-7 w-7 xs:h-8 xs:w-8 md:h-10 md:w-10"
                      >
                        <Minus size={12} className="xs:size-[14px] md:size-[16px]" />
                      </Button>
                      <span className="w-8 xs:w-10 md:w-12 text-center font-medium text-xs">{quantity}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={incrementQuantity}
                        className="h-7 w-7 xs:h-8 xs:w-8 md:h-10 md:w-10"
                      >
                        <Plus size={12} className="xs:size-[14px] md:size-[16px]" />
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col xs:flex-col sm:flex-row gap-1.5 xs:gap-2 sm:gap-2 md:gap-3 mb-4 xs:mb-4 sm:mb-6 md:mb-6">
                  {addToCartButton && (
                    <Button
                      className="bg-primary hover:opacity-90 text-primary-foreground rounded-full flex-1 gap-2 h-12 text-sm font-bold shadow-md hover:shadow-lg transition-all"
                      onClick={handleAddToCart}
                    >
                      <ShoppingBag size={14} className="xs:size-[16px] md:size-[20px]" />
                      <span>{addToCartButton}</span>
                    </Button>
                  )}
                  {(isFavorite ? removeFromWishlistButton : addToWishlistButton) && (
                    <Button
                      variant="outline"
                      className={`h-12 px-5 rounded-full gap-2 border-border hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-semibold whitespace-nowrap transition-all ${isFavorite ? "border-rose-500 text-rose-500 hover:text-rose-600" : ""}`}
                      onClick={handleAddToWishlist}
                    >
                      <Heart size={14} className={`xs:size-[16px] md:size-[20px] ${isFavorite ? "fill-red-500 text-red-500" : ""}`} />
                      <span className="hidden sm:inline">
                        {isFavorite ? removeFromWishlistButton : addToWishlistButton}
                      </span>
                    </Button>
                  )}
                  {shareButtonTitle && (
                    <Button
                      variant="outline"
                      className="h-12 w-12 rounded-full border-border hover:border-primary/50 hover:bg-primary/10"
                      onClick={handleShare}
                      title={shareButtonTitle}
                    >
                      <Share2 size={14} className="xs:size-[16px] md:size-[20px]" />
                    </Button>
                  )}
                </div>
                <div className="rounded-2xl bg-muted/60 border border-border/80 p-3.5 mb-5 space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <ShieldCheck size={16} className="text-emerald-600" />
                      <span className="text-[11px] font-semibold text-foreground leading-tight">3D Secure &amp; iyzico</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Truck size={16} className="text-emerald-600" />
                      <span className="text-[11px] font-semibold text-foreground leading-tight">Hızlı Kargo</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <RotateCcw size={16} className="text-emerald-600" />
                      <span className="text-[11px] font-semibold text-foreground leading-tight">14 Gün İade</span>
                    </div>
                  </div>
                  {settings.phones?.[0] && (
                    <a
                      href={`https://wa.me/${settings.phones[0].replace(/\D/g, "").replace(/^0/, "90")}?text=${encodeURIComponent(`Merhaba, "${cleanProductTitle(product.name)}" (₺${product.price.toFixed(2)}) ürünü hakkında bilgi almak istiyorum.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold py-2.5 px-4 transition-colors shadow-xs"
                    >
                      <MessageCircle size={15} />
                      <span>WhatsApp’tan Bu Ürünü Sor</span>
                    </a>
                  )}
                </div>


                <div className="space-y-1.5 xs:space-y-2 sm:space-y-2 md:space-y-3 mb-4 xs:mb-4 sm:mb-6 md:mb-6">
                  {(effectiveStock > 0 ? inStockTitle : outOfStockStatusTitle) && (
                    <div className={`flex items-start gap-1.5 xs:gap-2 md:gap-3 p-2 xs:p-2.5 sm:p-3 md:p-4 rounded-lg border ${
                      effectiveStock > 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                    }`}>
                      <Check className={`mt-0 xs:mt-0 md:mt-0.5 flex-shrink-0 xs:size-[16px] md:size-[20px] ${effectiveStock > 0 ? 'text-green-600' : 'text-red-500'}`} size={14} />
                      <div className="min-w-0">
                        <p className={`font-medium text-xs ${effectiveStock > 0 ? 'text-green-900' : 'text-red-700'}`}>
                          {effectiveStock > 0 ? inStockTitle : outOfStockStatusTitle}
                        </p>
                        {effectiveStock > 0 && stockCountLabel && (
                          <p className="text-xs text-green-700">{effectiveStock} {stockCountLabel}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {(fastDeliveryTitle || fastDeliveryDescription) && (
                    <div className="flex items-start gap-1.5 xs:gap-2 md:gap-3 p-2 xs:p-2.5 sm:p-3 md:p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <Truck className="text-blue-600 mt-0 xs:mt-0 md:mt-0.5 flex-shrink-0 xs:size-[16px] md:size-[20px]" size={14} />
                      <div className="min-w-0">
                        {fastDeliveryTitle && (
                          <p className="font-medium text-blue-900 text-xs">{fastDeliveryTitle}</p>
                        )}
                        {fastDeliveryDescription && (
                          <p className="text-xs text-blue-700">{fastDeliveryDescription}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {(paymentOptionsTitle || paymentOptionsDescription) && (
                    <div className="flex items-start gap-1.5 xs:gap-2 md:gap-3 p-2 xs:p-2.5 sm:p-3 md:p-4 bg-primary/10 rounded-lg border border-primary/30">
                      <CreditCard className="text-primary mt-0 xs:mt-0 md:mt-0.5 flex-shrink-0 xs:size-[16px] md:size-[20px]" size={14} />
                      <div className="min-w-0">
                        {paymentOptionsTitle && (
                          <p className="font-medium text-foreground text-xs">{paymentOptionsTitle}</p>
                        )}
                        {paymentOptionsDescription && (
                          <p className="text-xs text-primary">{paymentOptionsDescription}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {(warrantyTitle || warrantyDescription) && (
                    <div className="flex items-start gap-1.5 xs:gap-2 md:gap-3 p-2 xs:p-2.5 sm:p-3 md:p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <Shield className="text-orange-600 mt-0 xs:mt-0 md:mt-0.5 flex-shrink-0 xs:size-[16px] md:size-[20px]" size={14} />
                      <div className="min-w-0">
                        {warrantyTitle && (
                          <p className="font-medium text-orange-900 text-xs">{warrantyTitle}</p>
                        )}
                        {warrantyDescription && (
                          <p className="text-xs text-orange-700">{warrantyDescription}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {product.tags?.length > 0 && tagsSectionTitle && (
                  <div className="bg-muted/50 p-2 xs:p-2.5 sm:p-3 md:p-4 rounded-lg">
                    <h3 className="font-bold text-xs md:text-sm mb-1.5 xs:mb-2 md:mb-3 text-foreground">{tagsSectionTitle}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {product.tags.map((tag) => (
                        <span key={tag} className="bg-primary/15 text-primary text-xs px-2 py-0.5 rounded-full">{tag}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {(tabDescription || tabSpecs || tabReviews) && (
          <section className="py-4 xs:py-6 sm:py-8 md:py-8 bg-card border-t border-b">
            <div className="container-custom px-2 xs:px-4 sm:px-6">
              <Tabs defaultValue="description">
                <TabsList className="grid grid-cols-3 mb-4 xs:mb-6 sm:mb-8 md:mb-8 text-xs">
                  {tabDescription && <TabsTrigger value="description">{tabDescription}</TabsTrigger>}
                  {tabSpecs && <TabsTrigger value="specifications">{tabSpecs}</TabsTrigger>}
                  {tabReviews && (
                    <TabsTrigger value="reviews">
                      {tabReviews} ({reviews.length})
                    </TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="description" className="space-y-4">
                  {descriptionHeading && (
                    <h2 className="text-sm font-semibold uppercase tracking-wide">{descriptionHeading}</h2>
                  )}
                  {product.description ? (
                    <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                      {product.description}
                    </p>
                  ) : emptyDescription ? (
                    <p className="text-xs text-muted-foreground italic">{emptyDescription}</p>
                  ) : null}
                  {product.longDescription && (
                    <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                      {product.longDescription}
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="specifications">
                  {specsHeading && (
                    <h2 className="text-sm font-semibold uppercase tracking-wide mb-4">{specsHeading}</h2>
                  )}
                  {specifications.length > 0 ? (
                    <div className="overflow-x-auto rounded-lg border border-border">
                      <table className="w-full text-xs">
                        <tbody>
                          {specifications.map((spec, index) => (
                            <tr key={index} className={index % 2 === 0 ? 'bg-muted/50' : 'bg-card'}>
                              <td className="py-3 px-4 font-medium text-foreground w-1/3">{spec.name}</td>
                              <td className="py-3 px-4 text-foreground">{spec.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : emptySpecs ? (
                    <p className="text-xs text-muted-foreground italic">{emptySpecs}</p>
                  ) : null}
                </TabsContent>

                <TabsContent value="reviews">
                  <div className="flex flex-col md:flex-row gap-6 md:gap-8">
                    <div className="md:w-1/3">
                      {reviewsHeading && (
                        <h2 className="text-sm font-semibold uppercase tracking-wide mb-3 md:mb-4">{reviewsHeading}</h2>
                      )}

                      <div className="bg-muted/50 p-4 md:p-6 rounded-lg">
                        <div className="flex items-center gap-2 mb-3 md:mb-4">
                          <span className="text-base font-semibold">{product.rating.toFixed(1)}</span>
                          <div>
                            <div className="flex">
                              {Array(5).fill(0).map((_, i) => (
                                <Star
                                  key={i}
                                  size={18}
                                  className={i < Math.round(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/50"}
                                />
                              ))}
                            </div>
                            {reviewsSummary && (
                              <p className="text-xs md:text-sm text-muted-foreground">
                                {reviews.length} {reviewsSummary}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5 md:space-y-2">
                          {[5, 4, 3, 2, 1].map((star) => {
                            const count = reviews.filter((r) => Math.round(r.rating) === star).length;
                            const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;

                            return (
                              <div key={star} className="flex items-center">
                                <span className="text-xs md:text-sm w-6">{star}</span>
                                <Star size={14} className="fill-yellow-400 text-yellow-400 mr-2" />
                                <div className="w-full bg-gray-200 rounded-full h-1.5 md:h-2">
                                  <div
                                    className="bg-yellow-400 h-1.5 md:h-2 rounded-full"
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                                <span className="text-xs md:text-sm text-muted-foreground ml-2 w-6 md:w-8">{count}</span>
                              </div>
                            );
                          })}
                        </div>

                        {writeReviewButton && (
                          <Button
                            type="button"
                            onClick={() => setShowReviewForm((prev) => !prev)}
                            className="btn-gradient w-full mt-4 md:mt-6 text-sm"
                          >
                            {showReviewForm ? "Vazgeç" : writeReviewButton}
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="md:w-2/3">
                      {showReviewForm && (
                        <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-xs">
                          {!isAuthenticated ? (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-bold text-foreground">Yorum yazmak için giriş yapın</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Ürün hakkında değerlendirme paylaşabilmek için hesabınıza giriş yapmanız gerekir.
                                </p>
                              </div>
                              <Button asChild size="sm" className="rounded-full bg-primary text-primary-foreground px-5 shrink-0">
                                <Link to="/login">Giriş Yap</Link>
                              </Button>
                            </div>
                          ) : (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                if (!product || !reviewComment.trim()) {
                                  toast.error("Lütfen yorumunuzu yazın.");
                                  return;
                                }
                                setIsSubmittingReview(true);
                                try {
                                  await createReview(product.id, {
                                    rating: reviewRating,
                                    title: reviewTitle.trim() || `${reviewRating} Yıldız Değerlendirme`,
                                    comment: reviewComment.trim(),
                                  });
                                  toast.success("Yorumunuz başarıyla eklendi!");
                                  setReviewTitle("");
                                  setReviewComment("");
                                  setReviewRating(5);
                                  setShowReviewForm(false);
                                  const refreshed = await getProductReviews(product.id, { page: 1, limit: 20 });
                                  setReviews(refreshed.items);
                                  if (refreshed.items.length > 0) {
                                    const avg =
                                      refreshed.items.reduce((sum, r) => sum + r.rating, 0) /
                                      refreshed.items.length;
                                    setProduct((prev) =>
                                      prev
                                        ? { ...prev, rating: Number(avg.toFixed(1)), reviewCount: refreshed.items.length }
                                        : prev
                                    );
                                  }
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : "Yorum eklenemedi.");
                                } finally {
                                  setIsSubmittingReview(false);
                                }
                              }}
                              className="space-y-4"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-foreground">Ürünü Değerlendir</h3>
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onMouseEnter={() => setReviewHoverRating(star)}
                                      onMouseLeave={() => setReviewHoverRating(0)}
                                      onClick={() => setReviewRating(star)}
                                      aria-label={`${star} yıldız`}
                                      className="p-0.5 transition-transform hover:scale-110"
                                    >
                                      <Star
                                        size={20}
                                        className={
                                          star <= (reviewHoverRating || reviewRating)
                                            ? "fill-amber-400 text-amber-400"
                                            : "text-muted-foreground/40"
                                        }
                                      />
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <Input
                                value={reviewTitle}
                                onChange={(e) => setReviewTitle(e.target.value)}
                                placeholder="Başlık (isteğe bağlı, örn: Çok memnun kaldım)"
                                maxLength={100}
                              />

                              <Textarea
                                value={reviewComment}
                                onChange={(e) => setReviewComment(e.target.value)}
                                placeholder="Ürün hakkındaki deneyiminizi yazın..."
                                rows={3}
                                required
                                maxLength={1000}
                              />

                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setShowReviewForm(false)}
                                  className="rounded-full"
                                >
                                  Vazgeç
                                </Button>
                                <Button
                                  type="submit"
                                  size="sm"
                                  disabled={isSubmittingReview}
                                  className="rounded-full bg-primary hover:opacity-90 text-primary-foreground px-5"
                                >
                                  {isSubmittingReview ? "Gönderiliyor..." : "Yorumu Gönder"}
                                </Button>
                              </div>
                            </form>
                          )}
                        </div>
                      )}

                      <div className="space-y-4 md:space-y-6">
                        {reviews.length === 0 && !showReviewForm && (
                          <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center">
                            <p className="text-sm font-medium text-foreground">Henüz değerlendirme yapılmamış.</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Bu ürün hakkında ilk yorumu siz yazabilirsiniz.
                            </p>
                          </div>
                        )}
                        {reviews.map((review) => (
                          <div key={review.id} className="border-b pb-4 md:pb-6 last:border-b-0">
                            <div className="flex items-start gap-3 md:gap-4">
                              <img
                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${review.userName}`}
                                alt={review.userName}
                                className="w-10 h-10 md:w-12 md:h-12 rounded-full object-cover"
                              />
                              <div className="flex-1">
                                <p className="font-medium text-sm">{review.userName}</p>
                                <div className="flex items-center gap-2">
                                  <div className="flex">
                                    {Array(5).fill(0).map((_, i) => (
                                      <Star
                                        key={i}
                                        size={14}
                                        className={i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/50"}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-xs md:text-sm text-muted-foreground">
                                    {new Date(review.createdAt).toLocaleDateString(undefined, {
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                  </span>
                                </div>
                                <p className="mt-1.5 md:mt-2 text-xs text-muted-foreground">{review.comment}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </section>
        )}

        {(similarProductsTitle || viewAllLink) && similarProducts.length > 0 && (
          <section className="py-8 md:py-16">
            <div className="container-custom px-4">
              <div className="flex flex-wrap items-center justify-between gap-3 md:gap-4 mb-6 md:mb-10">
                {similarProductsTitle && (
                  <h2 className="text-sm font-semibold uppercase tracking-wide">{similarProductsTitle}</h2>
                )}
                {viewAllLink && (
                  <Link to="/shop" className="flex items-center text-xs text-primary font-medium hover:underline">
                    {viewAllLink} <ChevronRight size={16} className="ml-1" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {similarProducts.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <RecentlyViewedSection excludeProductId={product.id} />
      {showStickyBar && addToCartButton && (
        <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-2xl animate-fade-in">
          <div className="rounded-2xl md:rounded-full bg-card/95 backdrop-blur-xl border border-border shadow-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl md:rounded-full bg-[#F4F3EF] dark:bg-muted p-1 border border-border/60 shrink-0 overflow-hidden">
                <img
                  src={getImageUrl(product.images[0] || product.image)}
                  alt={cleanProductTitle(product.name)}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                  {cleanProductTitle(product.name)}
                </p>
                <p className="text-xs sm:text-sm font-extrabold text-primary">
                  ₺{product.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={handleAddToCart}
              className="rounded-full bg-primary hover:opacity-90 text-primary-foreground text-xs sm:text-sm font-bold px-5 h-10 shrink-0 gap-1.5 shadow-md"
            >
              <ShoppingBag size={14} />
              <span>{addToCartButton}</span>
            </Button>
          </div>
        </div>
      )}
      <ImageLightbox
        images={product.images}
        activeIndex={selectedImage}
        title={cleanProductTitle(product.name)}
        open={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        onChangeIndex={(idx) => {
          setSelectedImage(idx);
          setZoomLevelIndex(0);
        }}
      />
      <Footer />
    </div>
  );
};

export default ProductDetail;
