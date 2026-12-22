import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import PageLayout from "@/components/layout/PageLayout";
import MobileActionBar from "@/components/layout/MobileActionBar";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { applyDynamicPageSeo } from "@/lib/apply-page-seo";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ProductCard from "@/components/ProductCard";
import ImageLightbox from "@/components/ImageLightbox";
import RecentlyViewedSection from "@/components/RecentlyViewedSection";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { createReview, getProduct, getProductReviews, getProducts } from "@/services/products.service";
import { cleanProductTitle, getImageUrl, PLACEHOLDER_IMAGE } from "@/lib/product-utils";
import { formatCategoryName, toSeoSlug } from "@/lib/category-utils";
import { buildProductWhatsAppHref, buildTelHref } from "@/lib/product-inquiry";
import { recordRecentlyViewed } from "@/lib/recently-viewed";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import type { Product, Review } from "@/types";
import { uiLabel, uiLabelOr, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { resolveTrustIcon } from "@/lib/trust-icons";
import {
  Check,
  ChevronRight,
  Heart,
  ImageIcon,
  Maximize2,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  Star,
  Zap,
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const formatTryPrice = (value: number) =>
  `₺${value.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const tabsSectionRef = useRef<HTMLElement>(null);
  const productUi = useAppPagesUi()?.product;
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const ZOOM_LEVELS = [1.5, 2.25, 3.2] as const;
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [zoomLevelIndex, setZoomLevelIndex] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [activeTab, setActiveTab] = useState("description");

  const settings = useSiteSettings();
  const trustItems = settings.storefrontContent?.trustItems ?? [];
  const siteName = settings.siteName || settings.name || "Mağaza";

  useEffect(() => {
    if (!product) return;
    const cleanTitle = cleanProductTitle(product.name) || product.name;
    applyDynamicPageSeo(settings, `/product/${product.id}`, {
      title: `${cleanTitle} | ${siteName}`,
      description: product.description,
      ogImage: product.image,
    });
  }, [product, settings, siteName]);

  useEffect(() => {
    const fetchProductData = async () => {
      try {
        setLoading(true);
        setError(null);
        setSelectedImage(0);
        setBrokenImages({});
        setQuantity(1);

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
            prev
              ? { ...prev, rating: Number(avg.toFixed(1)), reviewCount: reviewsData.items.length }
              : prev
          );
        }

        const similarData = await getProducts({
          category: productData.category,
          limit: 5,
          page: 1,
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

  const loadingLabel = uiLabelOr(productUi?.loadingLabel, "Ürün yükleniyor…");
  const notFoundTitle = uiLabelOr(productUi?.notFoundTitle, "Ürün bulunamadı");
  const backToShopButton = uiLabelOr(productUi?.backToShopButton, "Mağazaya Dön");
  const breadcrumbHome = uiLabel(productUi?.breadcrumbHome);
  const breadcrumbShop = uiLabel(productUi?.breadcrumbShop);
  const saleBadge = uiLabelOr(productUi?.saleBadge, "İndirim");
  const newBadge = uiLabelOr(productUi?.newBadge, "Yeni");
  const reviewsLabel = uiLabelOr(productUi?.reviewsLabel, "Değerlendirme");
  const discountBadge = uiLabelOr(productUi?.discountBadge, "İndirim");
  const colorLabel = uiLabel(productUi?.colorLabel);
  const colorPlaceholder = uiLabelOr(productUi?.colorPlaceholder, "Seçiniz");
  const sizeLabel = uiLabel(productUi?.sizeLabel);
  const sizePlaceholder = uiLabelOr(productUi?.sizePlaceholder, "Seçiniz");
  const addToCartButton = uiLabelOr(productUi?.addToCartButton, "Sepete Ekle");
  const buyNowButton = uiLabelOr(productUi?.buyNowButton, "Şimdi Al");
  const highlightsTitle = uiLabelOr(productUi?.highlightsTitle, "Öne Çıkan Özellikler");
  const removeFromWishlistButton = uiLabelOr(productUi?.removeFromWishlistButton, "Favoriden Çıkar");
  const addToWishlistButton = uiLabelOr(productUi?.addToWishlistButton, "Favorilere Ekle");
  const shareButtonTitle = uiLabelOr(productUi?.shareButtonTitle, "Paylaş");
  const inStockTitle = uiLabelOr(productUi?.inStockTitle, "Stokta");
  const outOfStockStatusTitle = uiLabelOr(productUi?.outOfStockStatusTitle, "Stokta yok");
  const stockCountLabel = uiLabelOr(productUi?.stockCountLabel, "adet");
  const tagsSectionTitle = uiLabel(productUi?.tagsSectionTitle);
  const tabDescription = uiLabelOr(productUi?.tabDescription, "Açıklama");
  const tabSpecs = uiLabelOr(productUi?.tabSpecs, "Özellikler");
  const tabReviews = uiLabelOr(productUi?.tabReviews, "Yorumlar");
  const descriptionHeading = uiLabelOr(productUi?.descriptionHeading, "Ürün Açıklaması");
  const emptyDescription = uiLabelOr(productUi?.emptyDescription, "Bu ürün için henüz açıklama eklenmemiş.");
  const specsHeading = uiLabelOr(productUi?.specsHeading, "Teknik Özellikler");
  const emptySpecs = uiLabelOr(productUi?.emptySpecs, "Bu ürün için teknik özellik bilgisi bulunmuyor.");
  const reviewsHeading = uiLabelOr(productUi?.reviewsHeading, "Müşteri Yorumları");
  const reviewsSummary = uiLabelOr(productUi?.reviewsSummary, "değerlendirme");
  const writeReviewButton = uiLabelOr(productUi?.writeReviewButton, "Yorum Yaz");
  const similarProductsTitle = uiLabelOr(productUi?.similarProductsTitle, "Benzer Ürünler");
  const viewAllLink = uiLabelOr(productUi?.viewAllLink, "Tümünü Gör");
  const categorySpecLabel = uiLabelOr(productUi?.categorySpecLabel, "Kategori");
  const stockSpecSuffix = uiLabelOr(productUi?.stockSpecSuffix, "Stok");
  const outOfStockTitle = uiLabelOr(productUi?.outOfStockTitle, "Stokta yok");
  const outOfStockDescription = uiLabelOr(productUi?.outOfStockDescription, "Bu ürün şu anda stokta bulunmuyor.");
  const addedToCartTitle = uiLabelOr(productUi?.addedToCartTitle, "Sepete eklendi");
  const addedToCartDescription = uiLabelOr(
    productUi?.addedToCartDescription,
    "{quantity} adet {name} sepetinize eklendi."
  );
  const shareCopiedToast = uiLabelOr(productUi?.shareCopiedToast, "Ürün bağlantısı kopyalandı");

  if (loading) {
    return (
      <PageLayout mainClassName="flex items-center justify-center py-16">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-primary border-t-transparent mb-4" />
          <p className="text-sm text-muted-foreground">{loadingLabel}</p>
        </div>
      </PageLayout>
    );
  }

  if (error || !product) {
    return (
      <PageLayout mainClassName="flex items-center justify-center py-16">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || notFoundTitle}</p>
          <Link to="/shop">
            <Button className="btn-gradient rounded-full px-6">{backToShopButton}</Button>
          </Link>
        </div>
      </PageLayout>
    );
  }

  const displayTitle = cleanProductTitle(product.name) || product.name;
  const categoryLabel = formatCategoryName(product.category);
  const categorySlug = toSeoSlug(product.category);

  const specifications = product.specifications?.length
    ? product.specifications
    : [
        { name: categorySpecLabel, value: categoryLabel },
        { name: stockSpecSuffix, value: `${product.stock ?? 0} ${stockCountLabel}` },
      ];

  const highlightSpecs = specifications.slice(0, 6);
  const highlightGridCols =
    highlightSpecs.length === 1
      ? "grid-cols-1"
      : highlightSpecs.length === 2
        ? "grid-cols-2"
        : "grid-cols-2 sm:grid-cols-3";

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

  const addProductToCart = async () => {
    if (effectiveStock <= 0) {
      toast.error(outOfStockTitle, { description: outOfStockDescription });
      return false;
    }
    await addToCart(
      { ...product, selectedSize, selectedColor } as Product & { selectedSize: string; selectedColor: string },
      quantity
    );
    if (isAuthenticated) {
      toast.success(addedToCartTitle, {
        description: addedToCartDescription
          .replace("{quantity}", String(quantity))
          .replace("{name}", displayTitle),
      });
    }
    return true;
  };

  const handleAddToCart = () => {
    void addProductToCart();
  };

  const handleBuyNow = async () => {
    const ok = await addProductToCart();
    if (ok) navigate("/order");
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
        await navigator.share({ title: displayTitle, url: window.location.href });
      } catch {
        // User cancelled share dialog
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(shareCopiedToast);
    }
  };

  const handleJumpToReviews = () => {
    setActiveTab("reviews");
    tabsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const badgeLabel = product.badge === "Sale" ? saleBadge : product.badge ? newBadge : undefined;
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const galleryImages = product.images
    .filter((img) => img?.trim())
    .filter((img, i, arr) => arr.indexOf(img) === i)
    .filter((img) => img !== PLACEHOLDER_IMAGE && !img.endsWith("/placeholder.svg"));
  const displayImages = galleryImages.length > 0 ? galleryImages : product.images.slice(0, 1);
  const showThumbnails = galleryImages.length > 1;
  const mainImageBroken = brokenImages[selectedImage];

  const renderStars = (rating: number, size = 14) =>
    Array(5)
      .fill(0)
      .map((_, i) => (
        <Star
          key={i}
          size={size}
          className={i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}
        />
      ));

  const primaryPhone = siteSettings.phones?.[0];
  const inquiryWhatsAppHref = buildProductWhatsAppHref(primaryPhone, displayTitle, siteSettings.siteName);
  const inquiryTelHref = buildTelHref(primaryPhone);

  const PurchaseActions = () => (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {effectiveStock > 0 && (
          <div className="flex items-center h-11 rounded-xl border border-border bg-background shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={decrementQuantity}
              disabled={quantity <= 1}
              aria-label="Adet azalt"
              className="h-11 w-10 rounded-l-xl rounded-r-none"
            >
              <Minus size={15} />
            </Button>
            <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={incrementQuantity}
              disabled={effectiveStock > 0 && quantity >= effectiveStock}
              aria-label="Adet artır"
              className="h-11 w-10 rounded-r-xl rounded-l-none"
            >
              <Plus size={15} />
            </Button>
          </div>
        )}

        <div
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            effectiveStock > 0
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
              : "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
          }`}
        >
          <Check size={13} className="shrink-0" />
          <span>
            {effectiveStock > 0
              ? `${inStockTitle} · ${effectiveStock} ${stockCountLabel}`
              : outOfStockStatusTitle}
          </span>
        </div>
      </div>

      {effectiveStock <= 0 ? (
        <div className="flex items-center gap-2">
          {inquiryWhatsAppHref ? (
            <Button
              asChild
              className="flex-1 min-w-0 h-11 px-3 sm:px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs sm:text-sm font-semibold shadow-sm"
            >
              <a href={inquiryWhatsAppHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} className="mr-1.5 shrink-0" />
                <span className="truncate">Ürün İçin Bilgi Al</span>
              </a>
            </Button>
          ) : (
            <Button
              asChild
              className="flex-1 min-w-0 h-11 px-3 sm:px-4 rounded-xl btn-gradient text-xs sm:text-sm font-semibold shadow-sm"
            >
              <Link to="/contact">
                <MessageCircle size={16} className="mr-1.5 shrink-0" />
                <span className="truncate">Ürün İçin Bilgi Al</span>
              </Link>
            </Button>
          )}
          {inquiryTelHref && (
            <Button
              asChild
              variant="outline"
              className="h-11 px-3 sm:px-4 rounded-xl border-primary text-primary text-xs sm:text-sm font-semibold hover:bg-primary/5 shrink-0"
            >
              <a href={inquiryTelHref}>
                <Phone size={15} className="mr-1.5 shrink-0" />
                <span>Ara</span>
              </a>
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            className={`h-11 w-11 shrink-0 rounded-xl ${isFavorite ? "border-red-300 text-red-500" : ""}`}
            onClick={handleAddToWishlist}
            title={isFavorite ? removeFromWishlistButton : addToWishlistButton}
            aria-label={isFavorite ? removeFromWishlistButton : addToWishlistButton}
          >
            <Heart size={18} className={isFavorite ? "fill-red-500" : ""} />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="flex-1 min-w-0 h-11 px-2.5 sm:px-4 rounded-xl border-primary text-primary text-xs sm:text-sm font-semibold hover:bg-primary/5"
            onClick={() => void handleBuyNow()}
          >
            <Zap size={15} className="mr-1 shrink-0" />
            <span className="truncate">{buyNowButton}</span>
          </Button>
          <Button
            className="flex-1 min-w-0 h-11 px-2.5 sm:px-4 rounded-xl btn-gradient text-xs sm:text-sm font-semibold shadow-sm"
            onClick={handleAddToCart}
          >
            <ShoppingBag size={15} className="mr-1 shrink-0" />
            <span className="truncate">{addToCartButton}</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className={`h-11 w-11 shrink-0 rounded-xl ${isFavorite ? "border-red-300 text-red-500" : ""}`}
            onClick={handleAddToWishlist}
            title={isFavorite ? removeFromWishlistButton : addToWishlistButton}
            aria-label={isFavorite ? removeFromWishlistButton : addToWishlistButton}
          >
            <Heart size={18} className={isFavorite ? "fill-red-500" : ""} />
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <PageLayout
      className="bg-[#f5f5f7] dark:bg-background"
      mobileBarOffset
      mobileBar={
        <MobileActionBar>
          <div className="flex items-center gap-3">
            <div className="shrink-0">
              <p className="text-lg font-bold text-primary tabular-nums leading-none">
                {formatTryPrice(product.price)}
              </p>
              {product.originalPrice && (
                <p className="text-[11px] text-muted-foreground line-through tabular-nums mt-0.5">
                  {formatTryPrice(product.originalPrice)}
                </p>
              )}
            </div>
            {effectiveStock <= 0 ? (
              <>
                {inquiryWhatsAppHref ? (
                  <Button
                    asChild
                    className="h-11 flex-1 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-sm"
                  >
                    <a href={inquiryWhatsAppHref} target="_blank" rel="noopener noreferrer">
                      <MessageCircle size={15} className="mr-1.5 shrink-0" />
                      <span className="truncate">Ürün İçin Bilgi Al</span>
                    </a>
                  </Button>
                ) : (
                  <Button
                    asChild
                    className="h-11 flex-1 rounded-xl btn-gradient font-semibold text-sm"
                  >
                    <Link to="/contact">Ürün İçin Bilgi Al</Link>
                  </Button>
                )}
                {inquiryTelHref && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 px-3.5 rounded-xl border-primary text-primary font-semibold text-sm shrink-0"
                  >
                    <a href={inquiryTelHref}>
                      <Phone size={15} className="mr-1 shrink-0" />
                      <span>Ara</span>
                    </a>
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="h-11 flex-1 rounded-xl border-primary text-primary font-semibold text-sm"
                  onClick={() => void handleBuyNow()}
                >
                  {buyNowButton}
                </Button>
                <Button
                  className="h-11 flex-1 rounded-xl btn-gradient font-semibold text-sm"
                  onClick={handleAddToCart}
                >
                  {addToCartButton}
                </Button>
              </>
            )}
          </div>
        </MobileActionBar>
      }
    >
      {(breadcrumbHome || breadcrumbShop) && (
        <div className="bg-background border-b border-border/60">
          <div className="container-custom py-2.5">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground overflow-x-auto">
              {breadcrumbHome && (
                <>
                  <Link to="/" className="hover:text-primary whitespace-nowrap transition-colors">
                    {breadcrumbHome}
                  </Link>
                  <ChevronRight size={12} className="shrink-0 opacity-40" />
                </>
              )}
              {breadcrumbShop && (
                <>
                  <Link to="/shop" className="hover:text-primary whitespace-nowrap transition-colors">
                    {breadcrumbShop}
                  </Link>
                  <ChevronRight size={12} className="shrink-0 opacity-40" />
                </>
              )}
              <Link
                to={`/category/${categorySlug}`}
                className="hover:text-primary whitespace-nowrap transition-colors"
              >
                {categoryLabel}
              </Link>
              <ChevronRight size={12} className="shrink-0 opacity-40" />
              <span className="text-foreground/80 font-medium line-clamp-1">{displayTitle}</span>
            </nav>
          </div>
        </div>
      )}

      <section className="py-5 sm:py-8">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_1fr] xl:grid-cols-[minmax(0,480px)_1fr] gap-6 lg:gap-8 xl:gap-10 lg:items-start">
            {/* Gallery */}
            <div className="w-full max-w-[460px] mx-auto lg:max-w-none lg:mx-0 lg:sticky lg:top-24">
              <div className="relative aspect-square w-full rounded-2xl bg-white dark:bg-card border border-border/60 shadow-xs overflow-hidden group">
                {mainImageBroken ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground/40 p-6">
                    <ImageIcon className="h-10 w-10 stroke-[1.25]" />
                    <p className="text-xs text-muted-foreground">Görsel yüklenemedi</p>
                  </div>
                ) : (
                  <img
                    src={getImageUrl(displayImages[selectedImage] ?? displayImages[0])}
                    alt={displayTitle}
                    onError={() => setBrokenImages((prev) => ({ ...prev, [selectedImage]: true }))}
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
                    style={{
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                      transform: `scale(${isImageZoomed ? ZOOM_LEVELS[zoomLevelIndex] : 1})`,
                    }}
                    className={`h-full w-full object-contain p-4 sm:p-6 transition-transform duration-200 ${
                      isImageZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
                    }`}
                  />
                )}

                <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
                  {discountPercent > 0 && (
                    <span className="rounded-md px-2 py-0.5 text-[11px] font-bold text-white bg-red-500 shadow-xs">
                      -%{discountPercent}
                    </span>
                  )}
                  {product.isFeatured && (
                    <span className="rounded-md px-2 py-0.5 text-[11px] font-bold text-white bg-amber-500 shadow-xs">
                      ÇOK SATAN
                    </span>
                  )}
                  {badgeLabel && (
                    <span className="rounded-md px-2 py-0.5 text-[11px] font-bold text-white bg-primary shadow-xs">
                      {badgeLabel}
                    </span>
                  )}
                </div>

                {!mainImageBroken && (
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    aria-label="Görseli büyüt"
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 hover:bg-background text-foreground border border-border/80 px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur-xs transition-colors"
                  >
                    <Maximize2 size={13} />
                    <span>Büyüt</span>
                  </button>
                )}
              </div>

              {showThumbnails && (
                <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {galleryImages.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      aria-label={`Görsel ${index + 1}`}
                      className={`h-16 w-16 shrink-0 rounded-xl border overflow-hidden bg-white dark:bg-card transition-all ${
                        selectedImage === index
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-border/70 opacity-75 hover:opacity-100"
                      }`}
                      onClick={() => setSelectedImage(index)}
                    >
                      <img
                        src={brokenImages[index] ? PLACEHOLDER_IMAGE : getImageUrl(image)}
                        alt=""
                        onError={() => setBrokenImages((prev) => ({ ...prev, [index]: true }))}
                        className="h-full w-full object-contain p-1"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product info */}
            <div className="min-w-0 bg-white dark:bg-card rounded-2xl border border-border/60 p-5 sm:p-7 shadow-xs">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/category/${categorySlug}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      {categoryLabel}
                    </Link>
                    {product.isFeatured && (
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 px-2 py-0.5 rounded-md">
                        Kategoride öne çıkan
                      </span>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-lg shrink-0"
                    onClick={handleShare}
                  >
                    <Share2 size={14} className="mr-1.5" />
                    {shareButtonTitle}
                  </Button>
                </div>

                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground leading-snug tracking-tight">
                    {displayTitle}
                  </h1>
                  {product.sku && (
                    <p className="text-xs text-muted-foreground mt-1 tracking-wide">SKU: {product.sku}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleJumpToReviews}
                  className="inline-flex flex-wrap items-center gap-2 group text-left"
                >
                  <div className="flex items-center gap-0.5">{renderStars(product.rating, 15)}</div>
                  <span className="text-sm font-semibold text-foreground tabular-nums">
                    {product.rating > 0 ? product.rating.toFixed(1) : "—"}
                  </span>
                  <span className="text-sm text-muted-foreground group-hover:text-primary transition-colors">
                    ({product.reviewCount || reviews.length} {reviewsLabel})
                  </span>
                  <ChevronRight size={14} className="text-muted-foreground group-hover:text-primary" />
                </button>

                <div className="flex items-baseline gap-3 flex-wrap pt-1 pb-2 border-b border-border/60">
                  <span className="text-2xl sm:text-3xl font-extrabold text-primary tabular-nums leading-none">
                    {formatTryPrice(product.price)}
                  </span>
                  {product.originalPrice && (
                    <>
                      <span className="text-base text-muted-foreground line-through tabular-nums">
                        {formatTryPrice(product.originalPrice)}
                      </span>
                      {discountPercent > 0 && (
                        <span className="text-xs font-bold text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400 px-2 py-0.5 rounded-md">
                          -%{discountPercent} {discountBadge}
                        </span>
                      )}
                    </>
                  )}
                </div>

                {availableColors.length > 0 && colorLabel && (
                  <div>
                    <p className="text-sm font-medium mb-2">
                      {colorLabel}: <span className="text-primary">{selectedColor || colorPlaceholder}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                            selectedColor === color
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {availableSizes.length > 0 && sizeLabel && (
                  <div>
                    <p className="text-sm font-medium mb-2">
                      {sizeLabel}: <span className="text-primary">{selectedSize || sizePlaceholder}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableSizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`min-w-[2.5rem] px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                            selectedSize === size
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <PurchaseActions />

                {settings.phones?.[0] && (
                  <a
                    href={`https://wa.me/${settings.phones[0].replace(/\D/g, "").replace(/^0/, "90")}?text=${encodeURIComponent(`Merhaba, "${displayTitle}" (${formatTryPrice(product.price)}) ürünü hakkında bilgi almak istiyorum.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs sm:text-sm font-bold py-2.5 px-4 transition-colors"
                  >
                    <MessageCircle size={16} />
                    <span>WhatsApp’tan Bu Ürünü Sor</span>
                  </a>
                )}
              </div>

              {highlightSpecs.length > 0 && (
                <div className="mt-6 pt-5 border-t border-border/60">
                  <h2 className="text-sm font-semibold mb-3">{highlightsTitle}</h2>
                  <div className={`grid ${highlightGridCols} gap-2.5`}>
                    {highlightSpecs.map((spec) => (
                      <div
                        key={spec.name}
                        className="rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5 flex flex-col justify-center"
                      >
                        <p className="text-[11px] text-muted-foreground font-medium truncate">{spec.name}</p>
                        <p className="text-xs sm:text-sm font-semibold text-foreground mt-0.5 line-clamp-2">
                          {spec.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trustItems.length > 0 && (
                <div className="mt-6 pt-5 border-t border-border/60">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {trustItems.map(({ icon, title, subtitle }) => {
                      const TrustIcon = resolveTrustIcon(icon);
                      return (
                        <div key={title} className="flex items-start gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                            <TrustIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground leading-tight">{title}</p>
                            {subtitle && (
                              <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">{subtitle}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <Link
                    to="/delivery-returns"
                    className="inline-flex items-center gap-1 mt-3.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                  >
                    <span>Teslimat ve iade koşulları</span>
                    <ChevronRight size={13} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section ref={tabsSectionRef} className="py-8 bg-white dark:bg-card border-y border-border/60 scroll-mt-24">
        <div className="container-custom">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="inline-flex h-auto w-full sm:w-auto gap-1 p-1 bg-muted/50 rounded-xl mb-6">
              <TabsTrigger value="description" className="flex-1 sm:flex-none rounded-lg px-5 py-2 text-sm">
                {tabDescription}
              </TabsTrigger>
              <TabsTrigger value="specifications" className="flex-1 sm:flex-none rounded-lg px-5 py-2 text-sm">
                {tabSpecs}
              </TabsTrigger>
              <TabsTrigger value="reviews" className="flex-1 sm:flex-none rounded-lg px-5 py-2 text-sm">
                {tabReviews} ({reviews.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="description" className="mt-0 max-w-3xl">
              <h2 className="text-base font-semibold mb-3">{descriptionHeading}</h2>
              {product.description ? (
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground italic">{emptyDescription}</p>
              )}
              {product.longDescription && (
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line mt-4">
                  {product.longDescription}
                </p>
              )}
              {product.tags?.length > 0 && tagsSectionTitle && (
                <div className="mt-6 pt-6 border-t">
                  <h3 className="text-sm font-semibold mb-2">{tagsSectionTitle}</h3>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag) => (
                      <span
                        key={tag}
                        className="bg-primary/10 text-primary text-xs px-2.5 py-1 rounded-full font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="specifications" className="mt-0 max-w-3xl">
              <h2 className="text-base font-semibold mb-4">{specsHeading}</h2>
              {specifications.length > 0 ? (
                <div className="rounded-xl border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <tbody>
                      {specifications.map((spec, index) => (
                        <tr
                          key={index}
                          className={index % 2 === 0 ? "bg-muted/30" : "bg-background"}
                        >
                          <td className="py-3 px-4 font-medium text-muted-foreground w-2/5 border-r border-border/50">
                            {spec.name}
                          </td>
                          <td className="py-3 px-4 text-foreground">{spec.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">{emptySpecs}</p>
              )}
            </TabsContent>

            <TabsContent value="reviews" className="mt-0">
              <div className="flex flex-col lg:flex-row gap-8">
                <div className="lg:w-72 shrink-0">
                  <h2 className="text-base font-semibold mb-4">{reviewsHeading}</h2>
                  <div className="rounded-xl border border-border p-5 bg-muted/20">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-3xl font-bold tabular-nums">{product.rating.toFixed(1)}</span>
                      <div>
                        <div className="flex">{renderStars(product.rating, 16)}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {reviews.length} {reviewsSummary}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const count = reviews.filter((r) => Math.round(r.rating) === star).length;
                        const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                        return (
                          <div key={star} className="flex items-center gap-2">
                            <span className="text-xs w-3 tabular-nums">{star}</span>
                            <div className="flex-1 bg-muted rounded-full h-1.5">
                              <div
                                className="bg-amber-400 h-1.5 rounded-full transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground w-5 tabular-nums">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                    <Button
                      type="button"
                      className="btn-gradient w-full mt-5 h-10 rounded-xl text-sm"
                      onClick={() => setShowReviewForm((prev) => !prev)}
                    >
                      {showReviewForm ? "Vazgeç" : writeReviewButton}
                    </Button>
                  </div>
                </div>

                <div className="flex-1 space-y-5">
                  {showReviewForm && (
                    <div className="mb-6 rounded-2xl border border-border bg-card p-5">
                      {!isAuthenticated ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-foreground">Yorum yazmak için giriş yapın</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Ürün hakkında değerlendirme paylaşabilmek için hesabınıza giriş yapmanız gerekir.
                            </p>
                          </div>
                          <Button asChild size="sm" className="rounded-full px-5 shrink-0">
                            <Link to="/login">Giriş Yap</Link>
                          </Button>
                        </div>
                      ) : (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!reviewComment.trim()) {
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
                                    ? {
                                        ...prev,
                                        rating: Number(avg.toFixed(1)),
                                        reviewCount: refreshed.items.length,
                                      }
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
                                  className="p-0.5"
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
                            placeholder="Başlık (isteğe bağlı)"
                            maxLength={100}
                            disabled={isSubmittingReview}
                          />
                          <Textarea
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder="Ürün hakkındaki deneyiminizi yazın..."
                            rows={3}
                            disabled={isSubmittingReview}
                          />
                          <Button type="submit" disabled={isSubmittingReview} className="rounded-full">
                            {isSubmittingReview ? "Gönderiliyor..." : "Yorumu Gönder"}
                          </Button>
                        </form>
                      )}
                    </div>
                  )}
                  {reviews.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">
                      Henüz yorum yapılmamış. İlk yorumu siz yazın.
                    </p>
                  ) : (
                    reviews.map((review) => (
                      <article key={review.id} className="border-b border-border/60 pb-5 last:border-0">
                        <div className="flex items-start gap-3">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${review.userName}`}
                            alt=""
                            className="w-10 h-10 rounded-full bg-muted"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm">{review.userName}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <div className="flex">{renderStars(review.rating, 12)}</div>
                              <span className="text-xs text-muted-foreground">
                                {new Date(review.createdAt).toLocaleDateString("tr-TR", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {similarProducts.length > 0 && (
        <section className="py-10 sm:py-14">
          <div className="container-custom">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-semibold">{similarProductsTitle}</h2>
              <Link to="/shop" className="text-sm text-primary font-medium hover:underline flex items-center">
                {viewAllLink}
                <ChevronRight size={15} className="ml-0.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {similarProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
      <RecentlyViewedSection excludeProductId={product.id} />
      <ImageLightbox
        images={product.images?.length ? product.images : product.image ? [product.image] : []}
        activeIndex={selectedImage}
        title={displayTitle}
        open={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        onChangeIndex={(idx) => {
          setSelectedImage(idx);
          setZoomLevelIndex(0);
        }}
      />
    </PageLayout>
  );
};

export default ProductDetail;
