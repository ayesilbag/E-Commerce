import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import PageLayout from "@/components/layout/PageLayout";
import MobileActionBar from "@/components/layout/MobileActionBar";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { applyDynamicPageSeo } from "@/lib/apply-page-seo";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ProductCard from "@/components/ProductCard";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { getProduct, getProductReviews, getProducts } from "@/services/products.service";
import { getImageUrl, PLACEHOLDER_IMAGE } from "@/lib/product-utils";
import type { Product, Review } from "@/types";
import { uiLabel, uiLabelOr, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { resolveTrustIcon } from "@/lib/trust-icons";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Heart,
  ImageIcon,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
    applyDynamicPageSeo(settings, `/product/${product.id}`, {
      title: `${product.name} | ${siteName}`,
      description: product.description,
      ogImage: product.image,
    });
  }, [product, settings, siteName]);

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

        if (productData.variants?.length) {
          const firstVariant = productData.variants[0];
          if (firstVariant.size) setSelectedSize(firstVariant.size);
          if (firstVariant.color) setSelectedColor(firstVariant.color);
        }

        const reviewsData = await getProductReviews(id, { page: 1, limit: 10 });
        setReviews(reviewsData.items);

        const similarData = await getProducts({
          category: productData.category,
          limit: 4,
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
  const quantityLabel = uiLabelOr(productUi?.quantityLabel, "Adet");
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

  const specifications = product.specifications?.length
    ? product.specifications
    : [
        { name: categorySpecLabel, value: product.category },
        { name: stockSpecSuffix, value: `${product.stock ?? 0}` },
      ];

  const highlightSpecs = specifications.slice(0, 6);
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
          .replace("{name}", product.name),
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
        await navigator.share({ title: product.name, url: window.location.href });
      } catch {}
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(shareCopiedToast);
    }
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
  const deliveryTrust = trustItems.find((t) => t.icon === "truck") ?? trustItems[0];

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

  const PurchaseActions = ({ compact = false }: { compact?: boolean }) => (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div className="flex items-center gap-3">
        <div className="flex items-center h-11 rounded-xl border border-border bg-background shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={decrementQuantity}
            disabled={quantity <= 1}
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
            className="h-11 w-10 rounded-r-xl rounded-l-none"
          >
            <Plus size={15} />
          </Button>
        </div>
        {!compact && effectiveStock > 0 && (
          <span className="text-xs text-muted-foreground">
            {effectiveStock} {stockCountLabel}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          className="flex-1 h-11 rounded-xl border-primary text-primary font-semibold hover:bg-primary/5"
          onClick={() => void handleBuyNow()}
          disabled={effectiveStock <= 0}
        >
          <Zap size={16} className="mr-1.5" />
          {buyNowButton}
        </Button>
        <Button
          className="flex-1 h-11 rounded-xl btn-gradient font-semibold shadow-sm"
          onClick={handleAddToCart}
          disabled={effectiveStock <= 0}
        >
          <ShoppingBag size={16} className="mr-1.5" />
          {addToCartButton}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className={`h-11 w-11 shrink-0 rounded-xl ${isFavorite ? "border-red-300 text-red-500" : ""}`}
          onClick={handleAddToWishlist}
          title={isFavorite ? removeFromWishlistButton : addToWishlistButton}
        >
          <Heart size={18} className={isFavorite ? "fill-red-500" : ""} />
        </Button>
      </div>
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
              <p className="text-xl font-bold text-primary tabular-nums leading-none">
                ₺{product.price.toFixed(0)}
              </p>
              {product.originalPrice && (
                <p className="text-[11px] text-muted-foreground line-through tabular-nums">
                  ₺{product.originalPrice.toFixed(0)}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              className="h-11 flex-1 rounded-xl border-primary text-primary font-semibold text-sm"
              onClick={() => void handleBuyNow()}
              disabled={effectiveStock <= 0}
            >
              {buyNowButton}
            </Button>
            <Button
              className="h-11 flex-1 rounded-xl btn-gradient font-semibold text-sm"
              onClick={handleAddToCart}
              disabled={effectiveStock <= 0}
            >
              {addToCartButton}
            </Button>
          </div>
        </MobileActionBar>
      }
    >
        {(breadcrumbHome || breadcrumbShop) && (
          <div className="bg-background border-b">
            <div className="container-custom py-3">
              <nav className="flex items-center gap-1.5 text-xs text-muted-foreground overflow-x-auto">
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
                  to={`/category/${product.category.toLowerCase()}`}
                  className="hover:text-primary whitespace-nowrap transition-colors"
                >
                  {product.category}
                </Link>
                <ChevronRight size={12} className="shrink-0 opacity-40" />
                <span className="text-foreground/70 line-clamp-1">{product.name}</span>
              </nav>
            </div>
          </div>
        )}

        <section className="py-4 sm:py-6">
          <div className="container-custom">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px)_1fr] xl:grid-cols-[minmax(0,440px)_1fr] gap-6 lg:gap-10 xl:gap-12 lg:items-start">
              {/* Gallery — Trendyol tarzı kompakt */}
              <div className="w-full max-w-[400px] mx-auto lg:max-w-none lg:mx-0 lg:sticky lg:top-20">
                <div className="relative aspect-square max-h-[min(360px,72vw)] sm:max-h-[380px] w-full rounded-xl bg-white dark:bg-card border border-border/50 overflow-hidden">
                  {mainImageBroken ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground/40 p-6">
                      <ImageIcon className="h-10 w-10 stroke-[1.25]" />
                      <p className="text-[11px] text-muted-foreground">Görsel yüklenemedi</p>
                    </div>
                  ) : (
                    <img
                      src={getImageUrl(displayImages[selectedImage] ?? displayImages[0])}
                      alt={product.name}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [selectedImage]: true }))}
                      className="h-full w-full object-contain p-3 sm:p-4"
                    />
                  )}

                  <div className="absolute top-2 left-2 flex flex-col gap-1">
                    {discountPercent > 0 && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white bg-emerald-600 shadow-sm">
                        %{discountPercent}
                      </span>
                    )}
                    {product.isFeatured && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white bg-amber-500 shadow-sm">
                        ÇOK SATAN
                      </span>
                    )}
                    {badgeLabel && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white bg-red-500 shadow-sm">
                        {badgeLabel}
                      </span>
                    )}
                  </div>
                </div>

                {showThumbnails && (
                  <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {galleryImages.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        className={`h-12 w-12 shrink-0 rounded-lg border overflow-hidden bg-white dark:bg-card transition-all ${
                          selectedImage === index
                            ? "border-primary ring-1 ring-primary"
                            : "border-border/70 opacity-75 hover:opacity-100"
                        }`}
                        onClick={() => setSelectedImage(index)}
                      >
                        <img
                          src={brokenImages[index] ? PLACEHOLDER_IMAGE : getImageUrl(image)}
                          alt=""
                          onError={() => setBrokenImages((prev) => ({ ...prev, [index]: true }))}
                          className="h-full w-full object-contain p-0.5"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product info */}
              <div className="min-w-0">
                <div className="space-y-3.5 sm:space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/category/${product.category.toLowerCase()}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      {product.category}
                    </Link>
                    {product.isFeatured && (
                      <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded">
                        Kategoride öne çıkan
                      </span>
                    )}
                  </div>

                  <h1 className="text-base sm:text-lg font-semibold text-foreground leading-snug tracking-tight">
                    {product.name}
                  </h1>

                  <button
                    type="button"
                    onClick={() => setActiveTab("reviews")}
                    className="flex flex-wrap items-center gap-2.5 group"
                  >
                    <div className="flex items-center gap-0.5">{renderStars(product.rating, 15)}</div>
                    <span className="text-sm font-semibold text-foreground tabular-nums">
                      {product.rating > 0 ? product.rating.toFixed(1) : "—"}
                    </span>
                    <span className="text-sm text-muted-foreground group-hover:text-primary transition-colors">
                      {product.reviewCount || reviews.length} {reviewsLabel}
                    </span>
                    <ChevronRight size={14} className="text-muted-foreground group-hover:text-primary" />
                  </button>

                  {product.sku && (
                    <p className="text-[11px] text-muted-foreground tracking-wide">SKU: {product.sku}</p>
                  )}

                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-2xl sm:text-[1.75rem] font-bold text-primary tabular-nums leading-none">
                      ₺{product.price.toFixed(0)}
                    </span>
                    {product.originalPrice && (
                      <>
                        <span className="text-sm text-muted-foreground line-through tabular-nums">
                          ₺{product.originalPrice.toFixed(0)}
                        </span>
                        {discountPercent > 0 && (
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded">
                            %{discountPercent} {discountBadge}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {deliveryTrust && (
                    <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                      <Truck size={15} className="shrink-0" />
                      <span>
                        <span className="font-medium">{deliveryTrust.title}</span>
                        {deliveryTrust.subtitle && (
                          <span className="text-emerald-600/80 dark:text-emerald-400/80"> · {deliveryTrust.subtitle}</span>
                        )}
                      </span>
                    </div>
                  )}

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

                  <div
                    className={`flex items-center gap-2 text-sm ${
                      effectiveStock > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"
                    }`}
                  >
                    <Check size={15} className="shrink-0" />
                    <span className="font-medium">
                      {effectiveStock > 0
                        ? `${inStockTitle} · ${effectiveStock} ${stockCountLabel}`
                        : outOfStockStatusTitle}
                    </span>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-0 text-xs text-muted-foreground hover:text-foreground"
                    onClick={handleShare}
                  >
                    <Share2 size={13} className="mr-1.5" />
                    {shareButtonTitle}
                  </Button>
                </div>

                {highlightSpecs.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-border/50">
                    <h2 className="text-sm font-semibold mb-3">{highlightsTitle}</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-px rounded-lg border border-border/60 overflow-hidden bg-border/60">
                      {highlightSpecs.map((spec) => (
                        <div
                          key={spec.name}
                          className="bg-white dark:bg-card px-3 py-2.5 min-h-[3.75rem] flex flex-col justify-center"
                        >
                          <p className="text-[10px] text-muted-foreground font-medium truncate">{spec.name}</p>
                          <p className="text-xs font-semibold text-foreground mt-0.5 line-clamp-2">{spec.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {trustItems.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-border/50">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                      {trustItems.map(({ icon, title, subtitle }) => {
                        const TrustIcon = resolveTrustIcon(icon);
                        return (
                          <div key={title} className="flex items-center gap-2 min-w-0">
                            <TrustIcon className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={1.75} />
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate">{title}</p>
                              {subtitle && (
                                <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <Link
                      to="/delivery-returns"
                      className="inline-block mt-3 text-[11px] text-muted-foreground hover:text-primary transition-colors"
                    >
                      Teslimat ve iade koşulları →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="py-8 bg-white dark:bg-card border-y border-border/60">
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
                      <Button className="btn-gradient w-full mt-5 h-10 rounded-xl text-sm">
                        {writeReviewButton}
                      </Button>
                    </div>
                  </div>

                  <div className="flex-1 space-y-5">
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
    </PageLayout>
  );
};

export default ProductDetail;
