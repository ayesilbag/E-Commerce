import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { applyDynamicPageSeo } from "@/lib/apply-page-seo";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Grid3X3, List } from "lucide-react";
import { getCategories } from "@/services/categories.service";
import { getProducts } from "@/services/products.service";
import { formatCategoryName, sortCategoriesForDisplay, toSeoSlug } from "@/lib/category-utils";
import CategoryCard from "@/components/CategoryCard";
import { CategoryGridSkeleton, ShopGridSkeleton } from "@/components/PageSkeletons";
import type { Category, Product } from "@/types";
import { uiLabel, useAppPagesUi } from "@/hooks/useAppPagesUi";

const CategoryPage = () => {
  const { categoryName: categorySlug } = useParams<{ categoryName?: string }>();
  const settings = useSiteSettings();
  const categoryUi = useAppPagesUi()?.category;
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const normalizedParamSlug = categorySlug ? toSeoSlug(decodeURIComponent(categorySlug)) : "";

  const category = categorySlug
    ? categories.find(
        (c) =>
          toSeoSlug(c.slug) === normalizedParamSlug ||
          toSeoSlug(c.name) === normalizedParamSlug
      )
    : null;

  const categoryLabel = categorySlug
    ? formatCategoryName(category?.name || decodeURIComponent(categorySlug))
    : undefined;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const categoriesData = await getCategories();
        setCategories(sortCategoriesForDisplay(categoriesData.filter((c) => c.isActive)));

        if (categorySlug) {
          const slug = toSeoSlug(decodeURIComponent(categorySlug));
          const matched = categoriesData.find(
            (c) =>
              toSeoSlug(c.slug) === slug ||
              toSeoSlug(c.name) === slug
          );

          if (matched) {
            const response = await getProducts({
              category: matched.name,
              page: 1,
              limit: 50,
            });
            setProducts(response.items);
          } else {
            setProducts([]);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : uiLabel(categoryUi?.loadError) ?? null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [categorySlug, categoryUi?.loadError]);

  useEffect(() => {
    if (!categorySlug) return;
    const label = formatCategoryName(category?.name || decodeURIComponent(categorySlug));
    applyDynamicPageSeo(settings, `/category/${categorySlug}`, {
      title: `${label} | ${settings.siteName || settings.name}`,
      description: category?.description || settings.seo?.defaultDescription || undefined,
      ogImage: category?.image || undefined,
    });
  }, [category, categorySlug, settings]);

  const viewModeLabel = uiLabel(categoryUi?.viewModeLabel);
  const emptyTitle = uiLabel(categoryUi?.emptyTitle);
  const emptyDescription = uiLabel(categoryUi?.emptyDescription);
  const viewAllProductsButton = uiLabel(categoryUi?.viewAllProductsButton);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 py-6 sm:py-10">
        <div className="container-custom px-4 sm:px-6 space-y-6">
          <div>
            {isLoading ? (
              categorySlug ? <ShopGridSkeleton count={8} /> : <CategoryGridSkeleton count={10} />
            ) : error ? (
              <div className="text-center py-12 text-red-500">{error}</div>
            ) : !categorySlug ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {categories.map((cat) => (
                  <CategoryCard key={cat.id} category={cat} variant="compact" />
                ))}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                    {products.length > 0 ? `${products.length} ürün listeleniyor` : ""}
                  </span>
                  {viewModeLabel && products.length > 0 && (
                    <div className="flex items-center gap-1.5 bg-card border border-border rounded-full p-1 shadow-2xs">
                      <span className="text-xs text-muted-foreground pl-2 pr-1">{viewModeLabel}</span>
                      <Button
                        variant={viewMode === "grid" ? "default" : "ghost"}
                        size="icon"
                        className={`h-8 w-8 rounded-full ${viewMode === "grid" ? "bg-primary text-primary-foreground" : ""}`}
                        onClick={() => setViewMode("grid")}
                      >
                        <Grid3X3 size={15} />
                      </Button>
                      <Button
                        variant={viewMode === "list" ? "default" : "ghost"}
                        size="icon"
                        className={`h-8 w-8 rounded-full ${viewMode === "list" ? "bg-primary text-primary-foreground" : ""}`}
                        onClick={() => setViewMode("list")}
                      >
                        <List size={15} />
                      </Button>
                    </div>
                  )}
                </div>

                {products.length > 0 ? (
                  <div
                    className={
                      viewMode === "grid"
                        ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4"
                        : "flex flex-col gap-4"
                    }
                  >
                    {products.map((product) => (
                      <div key={product.id} className={viewMode === "list" ? "w-full" : ""}>
                        <ProductCard product={product} layout={viewMode} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-card rounded-3xl border border-border/80 shadow-xs">
                    {emptyTitle && (
                      <h3 className="text-base font-bold mb-1.5 text-foreground">{emptyTitle}</h3>
                    )}
                    {emptyDescription && (
                      <p className="text-muted-foreground mb-5 text-sm">{emptyDescription}</p>
                    )}
                    {viewAllProductsButton && (
                      <Button className="bg-primary hover:opacity-90 text-primary-foreground rounded-full px-6 h-10 text-sm font-semibold" asChild>
                        <Link to="/shop">{viewAllProductsButton}</Link>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CategoryPage;
