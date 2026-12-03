import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { getCategories } from "@/services/categories.service";
import {
  sortCategoriesForDisplay,
  formatCategoryName,
  getCategoryIcon,
  resolveCategoryImageUrl,
} from "@/lib/category-utils";
import type { Category } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

const CategoryTile = ({ category }: { category: Category }) => {
  const Icon = getCategoryIcon(category.name);
  const displayName = formatCategoryName(category.name);
  const imageUrl = resolveCategoryImageUrl(category);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !imageFailed;

  return (
    <Link
      to={`/category/${encodeURIComponent(category.slug)}`}
      className="group relative shrink-0 w-36 h-44 sm:w-44 sm:h-52 rounded-3xl overflow-hidden bg-[#0B1F1A] border border-border/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >
      {showImage ? (
        <img
          src={imageUrl!}
          alt={displayName}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-110"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0B1F1A] via-[#12382E] to-emerald-800">
          <Icon className="w-12 h-12 text-emerald-300/70" strokeWidth={1.4} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
      <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-80 group-hover:opacity-100 group-hover:bg-emerald-400 group-hover:text-[#071914] transition-all">
        <ArrowUpRight className="w-3.5 h-3.5" />
      </div>
      <div className="absolute bottom-3.5 left-3.5 right-3.5">
        <span className="block text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow-xs">
          {displayName}
        </span>
      </div>
    </Link>
  );
};

const CategorySkeleton = () => (
  <div className="shrink-0 w-36 h-44 sm:w-44 sm:h-52 rounded-3xl bg-muted animate-pulse" />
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
    el.scrollBy({ left: dir === "left" ? -320 : 320, behavior: "smooth" });
  };

  return (
    <section className="py-8 sm:py-10 bg-background">
      <div className="container-custom px-4 sm:px-6">
        {(sectionTitle || viewAllLink) && (
          <div className="flex items-end justify-between mb-5 sm:mb-6">
            {sectionTitle && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400 mb-1">
                  Keşfet
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                  {sectionTitle}
                </h2>
              </div>
            )}
            <div className="flex items-center gap-2">
              {canScrollLeft && (
                <button
                  onClick={() => scroll("left")}
                  className="hidden sm:flex w-9 h-9 items-center justify-center bg-card rounded-full border border-border hover:border-primary/40 shadow-xs transition-all"
                  aria-label="Sola kaydır"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              {canScrollRight && (
                <button
                  onClick={() => scroll("right")}
                  className="hidden sm:flex w-9 h-9 items-center justify-center bg-card rounded-full border border-border hover:border-primary/40 shadow-xs transition-all"
                  aria-label="Sağa kaydır"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              {viewAllLink && (
                <Link
                  to="/categories"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F1A] dark:text-white bg-card border border-border hover:border-primary/50 px-4 py-2 rounded-full transition-colors shadow-xs"
                >
                  {viewAllLink}
                </Link>
              )}
            </div>
          </div>
        )}

        <div
          ref={scrollRef}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-2"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {isLoading
            ? Array.from({ length: 7 }).map((_, i) => <CategorySkeleton key={i} />)
            : categories.map((category) => (
                <CategoryTile key={category.id} category={category} />
              ))}
        </div>
      </div>
    </section>
  );
};

export default Categories;
