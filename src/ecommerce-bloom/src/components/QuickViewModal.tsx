import { useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "@/types";
import { cleanProductSnippet, cleanProductTitle, getImageUrl } from "@/lib/product-utils";
import { buildProductWhatsAppHref, buildTelHref } from "@/lib/product-inquiry";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRight, Heart, Loader2, MessageCircle, Minus, Phone, Plus, ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";

interface QuickViewModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const QuickViewModal = ({ product, open, onOpenChange }: QuickViewModalProps) => {
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const siteSettings = useSiteSettings();
  const productUi = useAppPagesUi()?.product;
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  if (!product) return null;

  const images = product.images?.length ? product.images : product.image ? [product.image] : [];
  const activeImage = images[selectedImage] ?? images[0] ?? product.image;
  const displayTitle = cleanProductTitle(product.name);
  const displaySnippet = cleanProductSnippet(product.description, 220);
  const inWishlist = isInWishlist(product.id);
  const isOutOfStock = product.stock <= 0;
  const primaryPhone = siteSettings.phones?.[0];
  const inquiryWhatsAppHref = buildProductWhatsAppHref(primaryPhone, displayTitle, siteSettings.siteName);
  const inquiryTelHref = buildTelHref(primaryPhone);
  const addToCartLabel = uiLabel(productUi?.cardAddToCartButton) || "Sepete Ekle";
  const addToCartSubmitting = uiLabel(productUi?.cardAddToCartSubmitting) || "Ekleniyor...";

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleAdd = async () => {
    if (isAdding) return;
    setIsAdding(true);
    try {
      await addToCart(product, quantity);
      if (uiLabel(productUi?.cardAddSuccessTitle)) {
        toast.success(productUi!.cardAddSuccessTitle!, { description: displayTitle, duration: 2000 });
      }
      onOpenChange(false);
    } catch {
      if (uiLabel(productUi?.cardAddErrorToast)) {
        toast.error(productUi!.cardAddErrorToast!);
      }
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden rounded-3xl border-border/80 bg-card gap-0">
        <DialogTitle className="sr-only">{displayTitle}</DialogTitle>
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Sol: Görsel */}
          <div className="bg-[#F4F3EF] dark:bg-muted/40 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-white dark:bg-card flex items-center justify-center">
              {discountPercent > 0 && (
                <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-xs font-extrabold text-white bg-[#E63946] shadow-sm">
                  -%{discountPercent}
                </span>
              )}
              <img
                src={getImageUrl(activeImage)}
                alt={displayTitle}
                className="w-full h-full object-contain p-4 transition-transform duration-300 hover:scale-105"
              />
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.slice(0, 5).map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`w-14 h-14 shrink-0 rounded-xl overflow-hidden border bg-white p-1 transition-all ${
                      selectedImage === idx
                        ? "ring-2 ring-primary border-primary"
                        : "border-border opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={getImageUrl(img)}
                      alt={displayTitle}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sağ: Bilgi & Aksiyon */}
          <div className="p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                {product.category && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/12 text-primary text-[11px] font-bold">
                    {product.category}
                  </span>
                )}
                {product.rating > 0 && (
                  <div className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 rounded-full">
                    <Star size={12} className="fill-amber-400 text-amber-400" />
                    <span className="text-xs font-semibold">{product.rating.toFixed(1)}</span>
                    {product.reviewCount > 0 && (
                      <span className="text-[11px] text-muted-foreground">({product.reviewCount})</span>
                    )}
                  </div>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight leading-snug mb-3">
                {displayTitle}
              </h2>

              <div className="flex items-baseline gap-2.5 mb-4">
                <span className="text-2xl font-extrabold text-foreground tracking-tight">
                  ₺{product.price.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-muted-foreground line-through">
                    ₺{product.originalPrice.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                )}
              </div>

              {displaySnippet && (
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-5 line-clamp-4">
                  {displaySnippet}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-border/70">
              {isOutOfStock ? (
                <div className="flex items-center gap-2">
                  {inquiryWhatsAppHref ? (
                    <Button
                      asChild
                      className="flex-1 h-11 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-bold shadow-md gap-2"
                    >
                      <a href={inquiryWhatsAppHref} target="_blank" rel="noopener noreferrer">
                        <MessageCircle size={15} />
                        <span>Ürün İçin Bilgi Al</span>
                      </a>
                    </Button>
                  ) : (
                    <Button
                      asChild
                      className="flex-1 h-11 rounded-full bg-primary hover:opacity-90 text-primary-foreground text-sm font-bold shadow-md gap-2"
                    >
                      <Link to="/contact" onClick={() => onOpenChange(false)}>
                        <MessageCircle size={15} />
                        <span>Ürün İçin Bilgi Al</span>
                      </Link>
                    </Button>
                  )}
                  {inquiryTelHref && (
                    <Button
                      asChild
                      variant="outline"
                      size="icon"
                      aria-label="Telefonla Ara"
                      className="h-11 w-11 rounded-full shrink-0 border-primary text-primary"
                    >
                      <a href={inquiryTelHref}>
                        <Phone size={16} />
                      </a>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Favorilere ekle"
                    onClick={() => (inWishlist ? removeFromWishlist(product.id) : addToWishlist(product))}
                    className={`h-11 w-11 rounded-full shrink-0 ${
                      inWishlist ? "border-rose-500 text-rose-500 bg-rose-50 dark:bg-rose-950/30" : ""
                    }`}
                  >
                    <Heart size={16} className={inWishlist ? "fill-rose-500" : ""} />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center rounded-full border border-border bg-muted/40 h-11 px-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                    >
                      <Minus size={14} />
                    </Button>
                    <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => setQuantity((q) => q + 1)}
                    >
                      <Plus size={14} />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    onClick={handleAdd}
                    disabled={isAdding}
                    className="flex-1 h-11 rounded-full bg-primary hover:opacity-90 text-primary-foreground text-sm font-bold shadow-md gap-2"
                  >
                    {isAdding ? <Loader2 size={15} className="animate-spin" /> : <ShoppingBag size={15} />}
                    <span>{isAdding ? addToCartSubmitting : addToCartLabel}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Favorilere ekle"
                    onClick={() => (inWishlist ? removeFromWishlist(product.id) : addToWishlist(product))}
                    className={`h-11 w-11 rounded-full shrink-0 ${
                      inWishlist ? "border-rose-500 text-rose-500 bg-rose-50 dark:bg-rose-950/30" : ""
                    }`}
                  >
                    <Heart size={16} className={inWishlist ? "fill-rose-500" : ""} />
                  </Button>
                </div>
              )}

              <Link
                to={`/product/${product.id}`}
                onClick={() => onOpenChange(false)}
                className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                <span>Ürün detay sayfasına git</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuickViewModal;
