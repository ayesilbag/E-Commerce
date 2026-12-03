import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCategories } from "@/services/categories.service";
import {
  sortCategoriesForDisplay,
  formatCategoryName,
  getCategoryIcon,
  resolveCategoryImageUrl,
} from "@/lib/category-utils";
import type { Category } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

const CategoryPill = ({ category }: { category: Category }) => {
  const Icon = getCategoryIcon(category.name);
  const displayName = formatCategoryName(category.name);
  const imageUrl = resolveCategoryImageUrl(category);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !imageFailed;

  return (
    <Link
      to={`/category/${encodeURIComponent(category.slug)}`}
      className="group flex flex-col items-center gap-2.5 shrink-0 w-24 sm:w-28"
    >
      <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-border/80 group-hover:border-primary/50 overflow-hidden bg-muted/40 shadow-xs transition-all duration-300 group-hover:shadow-md group-hover:-translate-y-1">
        {showImage ? (
          <img
            src={imageUrl!}
            alt={displayName}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/15 to-primary/5">
            <Icon className="w-8 h-8 sm:w-9 sm:h-9 text-primary/80" strokeWidth={1.6} />
          </div>
        )}
        <div className="absolute inset-0 ring-1 ring-inset ring-black/5 group-hover:ring-primary/30 rounded-2xl transition-all" />
      </div>
      <span className="text-[11px] sm:text-xs font-semibold text-foreground text-center leading-snug line-clamp-2 group-hover:text-primary transition-colors">
        {displayName}
      </span>
    </Link>
  );
};

const CategorySkeleton = () => (
  <div className="flex flex-col items-center gap-2 shrink-0 w-20 sm:w-24 animate-pulse">
    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-muted" />
    <div className="h-3 bg-muted rounded w-14" />
  </div>
);

const Categories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const categoryUi = useAppPagesUi()?.category;
  const sectionTitle = uiLabel(categoryUi?.sectionTitle);
  const viewAllLink = uiLabel(categoryUi?.viewAllLink);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategories();
        const sorted = sortCategoriesForDisplay(data.filter((c) => c.isActive));
        setCategories(sorted);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCategories();
  }, []);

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
  }, [categories]);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -240 : 240, behavior: "smooth" });
  };

  return (
    <section className="py-6 sm:py-8 bg-card border-b border-border">
      <div className="container-custom px-4 sm:px-6">
        {(sectionTitle || viewAllLink) && (
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          {sectionTitle && (
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-5 rounded-full bg-primary" />
            <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              {sectionTitle}
            </h2>
          </div>
          )}
          {viewAllLink && (
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/15 px-3 py-1.5 rounded-full transition-colors"
          >
            {viewAllLink}
          </Link>
          )}
        </div>
        )}

        <div className="relative">
          {canScrollLeft && (
            <button
              onClick={() => scroll("left")}
              className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center bg-card rounded-full shadow-md border border-border hover:bg-muted/50 transition-all"
            >
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </button>
          )}

          {canScrollRight && (
            <button
              onClick={() => scroll("right")}
              className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center bg-card rounded-full shadow-md border border-border hover:bg-muted/50 transition-all"
            >
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          )}

          <div
            ref={scrollRef}
            className="flex gap-4 sm:gap-5 overflow-x-auto pb-1"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {isLoading
              ? Array.from({ length: 10 }).map((_, i) => <CategorySkeleton key={i} />)
              : categories.map((category) => (
                  <CategoryPill key={category.id} category={category} />
                ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Categories;
