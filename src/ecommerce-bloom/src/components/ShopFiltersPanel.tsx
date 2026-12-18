import { ChevronDown, ChevronUp, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uiLabel } from "@/hooks/useAppPagesUi";
import { COLOR_SWATCH, type PriceRange } from "@/lib/shop-filter-utils";
import type { Category } from "@/types";
import type { ShopUiContent } from "@/types/app-pages-ui";

export type ShopFiltersPanelProps = {
  shop: ShopUiContent | null | undefined;
  categories: Category[];
  hideCategoryFilter?: boolean;
  expandedSections: string[];
  onToggleSection: (section: string) => void;
  selectedCategories: string[];
  selectedGenders: string[];
  selectedSizes: string[];
  selectedColors: string[];
  selectedFits: string[];
  selectedMaterials: string[];
  selectedSeasons: string[];
  selectedPriceRanges: string[];
  priceRanges: PriceRange[];
  onToggleCategory: (value: string) => void;
  onToggleGender: (value: string) => void;
  onToggleSize: (value: string) => void;
  onToggleColor: (value: string) => void;
  onToggleFit: (value: string) => void;
  onToggleMaterial: (value: string) => void;
  onToggleSeason: (value: string) => void;
  onTogglePriceRange: (value: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
};

const ShopFiltersPanel = ({
  shop,
  categories,
  hideCategoryFilter = false,
  expandedSections,
  onToggleSection,
  selectedCategories,
  selectedGenders,
  selectedSizes,
  selectedColors,
  selectedFits,
  selectedMaterials,
  selectedSeasons,
  selectedPriceRanges,
  priceRanges,
  onToggleCategory,
  onToggleGender,
  onToggleSize,
  onToggleColor,
  onToggleFit,
  onToggleMaterial,
  onToggleSeason,
  onTogglePriceRange,
  onClearFilters,
  hasActiveFilters,
}: ShopFiltersPanelProps) => {
  const filterCategoryTitle = uiLabel(shop?.filterCategoryTitle);
  const filterPriceTitle = uiLabel(shop?.filterPriceTitle);
  const clearFiltersLabel = uiLabel(shop?.clearFiltersLabel);

  const genderOptions = shop?.genderOptions?.filter((o) => o?.trim()) ?? [];
  const sizeOptions = shop?.sizeOptions?.filter((o) => o?.trim()) ?? [];
  const colorOptions = shop?.colorOptions?.filter((o) => o?.trim()) ?? [];
  const fitOptions = shop?.fitOptions?.filter((o) => o?.trim()) ?? [];
  const materialOptions = shop?.materialOptions?.filter((o) => o?.trim()) ?? [];
  const seasonOptions = shop?.seasonOptions?.filter((o) => o?.trim()) ?? [];

  const FilterGroup = ({
    title,
    items,
    selected,
    onToggle,
    variant = "list",
    renderItem = (item: string) => item,
  }: {
    title: string;
    items: string[];
    selected: string[];
    onToggle: (item: string) => void;
    variant?: "list" | "pills";
    renderItem?: (item: string) => string;
  }) => {
    const isExpanded = expandedSections.includes(title);

    return (
      <div className="border-b border-border/50 last:border-0">
        <button
          type="button"
          onClick={() => onToggleSection(title)}
          className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-primary"
        >
          <span className="text-sm font-medium text-foreground">{title}</span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </button>
        {isExpanded && variant === "pills" && (
          <div className="flex flex-wrap gap-2 pb-4">
            {items.map((item) => {
              const isSelected = selected.includes(item);
              const swatch = COLOR_SWATCH[item];
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onToggle(item)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border/60 bg-background text-foreground hover:border-primary/40 hover:bg-muted/50"
                  }`}
                >
                  {swatch && (
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-border/60"
                      style={{ backgroundColor: swatch }}
                    />
                  )}
                  {renderItem(item)}
                </button>
              );
            })}
          </div>
        )}
        {isExpanded && variant === "list" && (
          <div className="space-y-0.5 pb-4">
            {items.map((item) => {
              const isSelected = selected.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onToggle(item)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-primary/5 text-foreground"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">{renderItem(item)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      {!hideCategoryFilter && filterCategoryTitle && categories.length > 0 && (
        <FilterGroup
          title={filterCategoryTitle}
          items={categories.map((cat) => cat.name)}
          selected={selectedCategories}
          onToggle={onToggleCategory}
        />
      )}

      {uiLabel(shop?.filterGenderTitle) && genderOptions.length > 0 && (
        <FilterGroup
          title={shop!.filterGenderTitle!}
          items={genderOptions}
          selected={selectedGenders}
          onToggle={onToggleGender}
          variant="pills"
        />
      )}

      {uiLabel(shop?.filterSizeTitle) && sizeOptions.length > 0 && (
        <FilterGroup
          title={shop!.filterSizeTitle!}
          items={sizeOptions}
          selected={selectedSizes}
          onToggle={onToggleSize}
          variant="pills"
        />
      )}

      {uiLabel(shop?.filterColorTitle) && colorOptions.length > 0 && (
        <FilterGroup
          title={shop!.filterColorTitle!}
          items={colorOptions}
          selected={selectedColors}
          onToggle={onToggleColor}
          variant="pills"
        />
      )}

      {filterPriceTitle && priceRanges.length > 0 && (
        <div className="border-b border-border/50 last:border-0">
          <button
            type="button"
            onClick={() => onToggleSection(filterPriceTitle)}
            className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-primary"
          >
            <span className="text-sm font-medium text-foreground">{filterPriceTitle}</span>
            {expandedSections.includes(filterPriceTitle) ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
          </button>
          {expandedSections.includes(filterPriceTitle) && (
            <div className="flex flex-wrap gap-2 pb-4">
              {priceRanges.map((range) => {
                const isSelected = selectedPriceRanges.includes(range.value);
                return (
                  <button
                    key={range.value}
                    type="button"
                    onClick={() => onTogglePriceRange(range.value)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary shadow-sm"
                        : "border-border/60 bg-background text-foreground hover:border-primary/40 hover:bg-muted/50"
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {uiLabel(shop?.filterFitTitle) && fitOptions.length > 0 && (
        <FilterGroup
          title={shop!.filterFitTitle!}
          items={fitOptions}
          selected={selectedFits}
          onToggle={onToggleFit}
          variant="pills"
        />
      )}

      {uiLabel(shop?.filterMaterialTitle) && materialOptions.length > 0 && (
        <FilterGroup
          title={shop!.filterMaterialTitle!}
          items={materialOptions}
          selected={selectedMaterials}
          onToggle={onToggleMaterial}
          variant="pills"
        />
      )}

      {uiLabel(shop?.filterSeasonTitle) && seasonOptions.length > 0 && (
        <FilterGroup
          title={shop!.filterSeasonTitle!}
          items={seasonOptions}
          selected={selectedSeasons}
          onToggle={onToggleSeason}
          variant="pills"
        />
      )}

      {hasActiveFilters && clearFiltersLabel && (
        <Button
          variant="outline"
          className="mt-2 w-full rounded-xl border-primary/30 text-primary hover:bg-primary/5 hover:text-primary"
          onClick={onClearFilters}
        >
          <X className="mr-2 h-4 w-4" />
          {clearFiltersLabel}
        </Button>
      )}
    </div>
  );
};

export default ShopFiltersPanel;
