import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageLayout from "@/components/layout/PageLayout";
import ShopProductListingSection from "@/components/ShopProductListingSection";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { applyDynamicPageSeo } from "@/lib/apply-page-seo";
import CategoryCard from "@/components/CategoryCard";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { getCategories } from "@/services/categories.service";
import {
  formatCategoryName,
  sortCategoriesForDisplay,
} from "@/lib/category-utils";
import type { Category } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";
import { useShopProductListing } from "@/hooks/useShopProductListing";

const CategoryPage = () => {
  const { categoryName: categorySlug } = useParams<{ categoryName?: string }>();
  const settings = useSiteSettings();
  const categoryUi = useAppPagesUi()?.category;
  const shopUi = useAppPagesUi()?.shop;

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const category = categorySlug
    ? categories.find(
        (c) =>
          c.slug.toLowerCase() === decodeURIComponent(categorySlug).toLowerCase() ||
          c.name.toLowerCase() === decodeURIComponent(categorySlug).toLowerCase(),
      )
    : null;

  const categoryLabel = categorySlug
    ? formatCategoryName(category?.name || decodeURIComponent(categorySlug))
    : undefined;

  const allCategoriesTitle = uiLabel(categoryUi?.allCategoriesTitle);
  const allCategoriesSubtitle = uiLabel(categoryUi?.allCategoriesSubtitle);
  const emptyTitle = uiLabel(categoryUi?.emptyTitle);
  const emptyDescription = uiLabel(categoryUi?.emptyDescription);
  const viewAllProductsButton = uiLabel(categoryUi?.viewAllProductsButton);

  const listing = useShopProductListing({
    shop: shopUi,
    lockedCategory: category?.name,
    enabled: Boolean(categorySlug && category),
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);
        const categoriesData = await getCategories();
        setCategories(sortCategoriesForDisplay(categoriesData.filter((c) => c.isActive)));
      } catch {
        setCategories([]);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!categorySlug) return;
    const label = formatCategoryName(category?.name || decodeURIComponent(categorySlug));
    applyDynamicPageSeo(settings, `/category/${categorySlug}`, {
      title: `${label} | ${settings.siteName || settings.name}`,
      description: category?.description || settings.seo?.defaultDescription || undefined,
      ogImage: category?.image || undefined,
    });
  }, [category, categorySlug, settings]);

  const categoryNotFound =
    Boolean(categorySlug) && !categoriesLoading && categories.length > 0 && !category;

  return (
    <PageLayout>
        {!categorySlug ? (
          <section className="page-section">
            <div className="container-custom">
              <div className="mb-8 md:mb-10">
                {allCategoriesTitle && (
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                    {allCategoriesTitle}
                  </h1>
                )}
                {allCategoriesSubtitle && (
                  <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-2xl">
                    {allCategoriesSubtitle}
                  </p>
                )}
              </div>

              {categoriesLoading ? (
                <div className="flex justify-center py-16">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                  {categories.map((cat) => (
                    <CategoryCard key={cat.id} category={cat} />
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="page-section">
            <div className="container-custom">
              {categoriesLoading ? (
                <div className="flex justify-center py-16">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : categoryNotFound ? (
                <div className="rounded-2xl border border-border/60 bg-card px-6 py-16 text-center shadow-sm">
                  <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground/40" strokeWidth={1.25} />
                  {emptyTitle && (
                    <h3 className="text-base font-semibold text-foreground mb-2">{emptyTitle}</h3>
                  )}
                  {emptyDescription && (
                    <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                      {emptyDescription}
                    </p>
                  )}
                  {viewAllProductsButton && (
                    <Button className="rounded-xl" asChild>
                      <Link to="/shop">{viewAllProductsButton}</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <ShopProductListingSection
                  shop={shopUi}
                  listing={listing}
                  header={
                    categoryLabel ? (
                      <div className="mb-6 min-w-0">
                        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                          {categoryLabel}
                        </h1>
                        {category?.description && (
                          <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2 max-w-2xl">
                            {category.description}
                          </p>
                        )}
                      </div>
                    ) : null
                  }
                  emptyMessage={
                    <div className="rounded-2xl border border-border/60 bg-card px-6 py-16 text-center shadow-sm">
                      <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground/40" strokeWidth={1.25} />
                      {emptyTitle && (
                        <h3 className="text-base font-semibold text-foreground mb-2">{emptyTitle}</h3>
                      )}
                      {emptyDescription && (
                        <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                          {emptyDescription}
                        </p>
                      )}
                      {viewAllProductsButton && (
                        <Button className="rounded-xl" asChild>
                          <Link to="/shop">{viewAllProductsButton}</Link>
                        </Button>
                      )}
                    </div>
                  }
                />
              )}
            </div>
          </section>
        )}
    </PageLayout>
  );
};

export default CategoryPage;
