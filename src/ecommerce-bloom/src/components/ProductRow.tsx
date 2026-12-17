import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getProducts } from "@/services/products.service";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types";
import type { ProductsFilterParams } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

interface ProductRowProps {
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  params?: ProductsFilterParams;
  badgeColor?: string;
  limit?: number;
}

const ProductCardSkeleton = () => (
  <div className="shrink-0 w-40 xs:w-44 sm:w-48 md:w-52 animate-pulse">
    <div className="aspect-square bg-muted rounded-xl mb-3" />
    <div className="space-y-2 px-1">
      <div className="h-3 bg-muted rounded w-3/4" />
      <div className="h-3 bg-muted rounded w-1/2" />
      <div className="h-4 bg-muted rounded w-1/3" />
    </div>
  </div>
);

const ProductRow = ({
  title,
  subtitle,
  viewAllHref = "/shop",
  params = {},
  limit = 10,
}: ProductRowProps) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const viewAllLink = uiLabel(useAppPagesUi()?.category?.viewAllLink);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setIsLoading(true);
        const response = await getProducts({ page: 1, limit, ...params });
        setProducts(response.items);
      } catch (err) {
        console.error("ProductRow fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, [limit, params.sort]);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [products]);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  if (!isLoading && products.length === 0) return null;

  const useBalancedGrid = !isLoading && products.length > 0 && products.length <= 4;

  return (
    <section className="py-7 sm:py-10 bg-background border-b border-border/60">
      <div className="container-custom px-4 sm:px-6">
        <div className="flex items-end justify-between gap-3 mb-5 sm:mb-6">
          <div className="flex items-start gap-3">
            <span className="w-1.5 h-7 rounded-full bg-primary mt-0.5 shrink-0" />
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight leading-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">{subtitle}</p>
              )}
            </div>
          </div>
          {viewAllLink && (
          <Link
            to={viewAllHref}
            className="inline-flex items-center gap-1 text-xs font-bold text-foreground bg-card border border-border hover:border-primary/50 hover:text-primary px-4 py-2 rounded-full transition-all shadow-2xs shrink-0"
          >
            {viewAllLink}
          </Link>
          )}
        </div>

        {useBalancedGrid ? (
          <div className={`grid gap-3.5 sm:gap-5 ${products.length === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
        <div className="relative">
          {canScrollLeft && (
            <button
              onClick={() => scroll("left")}
              className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 flex items-center justify-center bg-card rounded-full shadow-md border border-border hover:border-primary/40 hover:bg-accent transition-all"
              aria-label="Sola kaydır"
            >
              <ChevronLeft className="w-4 h-4 text-foreground" />
            </button>
          )}
          {canScrollRight && (
            <button
              onClick={() => scroll("right")}
              className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 flex items-center justify-center bg-card rounded-full shadow-md border border-border hover:border-primary/40 hover:bg-accent transition-all"
              aria-label="Sağa kaydır"
            >
              <ChevronRight className="w-4 h-4 text-foreground" />
            </button>
          )}

          <div
            ref={scrollRef}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-2"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : products.map((product) => (
                  <div
                    key={product.id}
                    className="shrink-0 w-44 xs:w-48 sm:w-52 md:w-56"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
          </div>
        </div>
        )}
      </div>
    </section>
  );
};

export default ProductRow;
