import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCategories } from "@/services/categories.service";
import {
  sortCategoriesForDisplay,
  formatCategoryName,
  getCategoryIcon,
  resolveCategoryImageUrl,
} from "@/lib/category-utils";
import type { Category } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

const CategoryTile = ({ category }: { category: Category; index?: number }) => {
  const Icon = getCategoryIcon(category.name);
  const displayName = formatCategoryName(category.name);
  const imageUrl = resolveCategoryImageUrl(category);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !imageFailed;

  return (
    <Link
      to={`/category/${encodeURIComponent(category.slug)}`}
      className="group rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 p-2 flex flex-col gap-2"
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-muted/40">
        {showImage ? (
          <img
            src={imageUrl!}
            alt={displayName}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
            <Icon className="w-7 h-7 text-primary/70" strokeWidth={1.6} />
          </div>
        )}
      </div>

      <span className="text-[11px] sm:text-xs font-bold text-center text-foreground group-hover:text-primary leading-tight line-clamp-2 px-0.5 pb-0.5 transition-colors">
        {displayName}
      </span>
    </Link>
  );
};

const CategorySkeleton = () => (
  <div className="aspect-[4/5] rounded-2xl bg-muted animate-pulse" />
);

const Categories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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

  return (
    <section className="pt-5 pb-6 sm:pt-6 sm:pb-8 bg-background">
      <div className="container-custom px-4 sm:px-6">
        {(sectionTitle || viewAllLink) && (
          <div className="flex items-end justify-between mb-4 sm:mb-5">
            {sectionTitle && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary mb-0.5">
                  Keşfet
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                  {sectionTitle}
                </h2>
              </div>
            )}
            {viewAllLink && (
              <Link
                to="/categories"
                className="inline-flex items-center gap-1 text-xs font-bold text-foreground bg-card border border-border hover:border-primary/50 px-4 py-2 rounded-full transition-colors shadow-xs"
              >
                {viewAllLink}
              </Link>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-9 gap-2.5 sm:gap-3">
          {isLoading
            ? Array.from({ length: 9 }).map((_, i) => <CategorySkeleton key={i} />)
            : categories.map((category, index) => (
                <CategoryTile key={category.id} category={category} index={index} />
              ))}
        </div>
      </div>
    </section>
  );
};

export default Categories;
