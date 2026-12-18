import ProductCard from "@/components/ProductCard";
import ShopFiltersPanel from "@/components/ShopFiltersPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { uiLabel } from "@/hooks/useAppPagesUi";
import type { useShopProductListing } from "@/hooks/useShopProductListing";
import type { ShopUiContent } from "@/types/app-pages-ui";
import { Grid3X3, LayoutGrid, SlidersHorizontal, X } from "lucide-react";
import type { ReactNode } from "react";

type ListingState = ReturnType<typeof useShopProductListing>;

type ShopProductListingSectionProps = {
  shop: ShopUiContent | null | undefined;
  listing: ListingState;
  header?: ReactNode;
  emptyMessage?: ReactNode;
};

const ShopProductListingSection = ({
  shop,
  listing,
  header,
  emptyMessage,
}: ShopProductListingSectionProps) => {
  const {
    products,
    productCount,
    isLoading,
    hasMore,
    observerTarget,
    sortBy,
    setSortBy,
    sortOptions,
    gridDensity,
    setGridDensity,
    showFilters,
    setShowFilters,
    filtersPanelProps,
    activeFilterChips,
    clearFilters,
    hasActiveFilters,
  } = listing;

  const filtersButtonLabel = uiLabel(shop?.filtersButtonLabel);
  const clearFiltersLabel = uiLabel(shop?.clearFiltersLabel);
  const sortLabel = uiLabel(shop?.sortLabel);
  const resultsLabel = uiLabel(shop?.resultsLabel) ?? "ürün";

  return (
    <div className="grid gap-6 md:grid-cols-12 lg:gap-8">
      <aside className="hidden md:col-span-3 md:block lg:col-span-3">
        <div className="sticky top-24 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-border/60 bg-card shadow-sm">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border/60 bg-card/95 px-5 py-4 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              {filtersButtonLabel && (
                <h2 className="text-sm font-semibold text-foreground">{filtersButtonLabel}</h2>
              )}
            </div>
            {hasActiveFilters && clearFiltersLabel && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-primary transition-colors hover:text-primary/80"
              >
                {clearFiltersLabel}
              </button>
            )}
          </div>
          <div className="px-5 py-2">
            <ShopFiltersPanel {...filtersPanelProps} />
          </div>
        </div>
      </aside>

      <div className="md:col-span-9 lg:col-span-9">
        {header}

        <div className="mb-6 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {filtersButtonLabel && (
                <Button
                  variant="outline"
                  size="sm"
                  className="md:hidden h-9 gap-2 rounded-xl border-border/60"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {filtersButtonLabel}
                  {hasActiveFilters && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                      {activeFilterChips.length}
                    </span>
                  )}
                </Button>
              )}
              {resultsLabel && (
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">{productCount}</span>{" "}
                  {resultsLabel}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {sortOptions.length > 0 && (
                <div className="flex flex-1 items-center gap-2 sm:flex-none">
                  {sortLabel && (
                    <span className="hidden shrink-0 text-xs font-medium text-muted-foreground sm:inline">
                      {sortLabel}
                    </span>
                  )}
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="h-9 w-full min-w-[160px] rounded-xl border-border/60 bg-background text-sm sm:w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sortOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex shrink-0 items-center rounded-xl border border-border/60 bg-muted/30 p-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 rounded-lg ${
                    gridDensity === "comfortable"
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => setGridDensity("comfortable")}
                  aria-label="Geniş grid"
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 rounded-lg ${
                    gridDensity === "compact"
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => setGridDensity("compact")}
                  aria-label="Sıkı grid"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {activeFilterChips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
              {activeFilterChips.map((chip) => (
                <Badge
                  key={chip.key}
                  variant="secondary"
                  className="gap-1 rounded-full border-0 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/15"
                >
                  {chip.label}
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-primary/20"
                    aria-label="Filtreyi kaldır"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {clearFiltersLabel && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  {clearFiltersLabel}
                </button>
              )}
            </div>
          )}
        </div>

        {showFilters && (
          <div className="mb-6 rounded-2xl border border-border/60 bg-card shadow-sm md:hidden">
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                {filtersButtonLabel && (
                  <h3 className="text-sm font-semibold text-foreground">{filtersButtonLabel}</h3>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto px-4 py-2">
              <ShopFiltersPanel {...filtersPanelProps} />
            </div>
          </div>
        )}

        {isLoading && products.length === 0 ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : products.length > 0 ? (
          <div
            className={`grid gap-4 sm:gap-5 ${
              gridDensity === "comfortable"
                ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
            }`}
          >
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant={gridDensity === "compact" ? "compact" : "default"}
              />
            ))}
          </div>
        ) : (
          emptyMessage ?? (
            <div className="text-center py-12">
              {uiLabel(shop?.emptyDescription) && (
                <p className="text-muted-foreground text-sm">{shop!.emptyDescription}</p>
              )}
              {uiLabel(shop?.emptyTitle) && !uiLabel(shop?.emptyDescription) && (
                <p className="text-muted-foreground text-sm">{shop!.emptyTitle}</p>
              )}
            </div>
          )
        )}

        {hasMore && products.length > 0 && (
          <div ref={observerTarget} className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopProductListingSection;
