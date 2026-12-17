import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { clearRecentlyViewed, getRecentlyViewed } from "@/lib/recently-viewed";
import type { Product } from "@/types";
import { Clock, Trash2 } from "lucide-react";

interface RecentlyViewedSectionProps {
  excludeProductId?: string;
}

const RecentlyViewedSection = ({ excludeProductId }: RecentlyViewedSectionProps) => {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    setItems(getRecentlyViewed(excludeProductId));
  }, [excludeProductId]);

  if (items.length === 0) return null;

  const handleClear = () => {
    clearRecentlyViewed();
    setItems([]);
  };

  return (
    <section className="py-8 sm:py-10 bg-background border-t border-border/60">
      <div className="container-custom px-4 sm:px-6">
        <div className="flex items-end justify-between gap-3 mb-5 sm:mb-6">
          <div className="flex items-start gap-3">
            <span className="w-1.5 h-7 rounded-full bg-primary mt-0.5 shrink-0" />
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary mb-0.5">
                <Clock className="w-3 h-3" />
                Kaldığınız Yerden
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight leading-tight">
                Son İnceledikleriniz
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors px-3 py-1.5 rounded-full border border-border/80 bg-card"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Temizle</span>
          </button>
        </div>

        <div
          className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-2"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {items.map((product) => (
            <div key={product.id} className="shrink-0 w-44 sm:w-52 md:w-56">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecentlyViewedSection;
