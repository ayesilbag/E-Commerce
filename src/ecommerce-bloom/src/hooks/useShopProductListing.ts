import { useEffect, useMemo, useRef, useState } from "react";
import { getProducts, type ProductsFilterParams } from "@/services/products.service";
import { getCategories } from "@/services/categories.service";
import { uiLabel } from "@/hooks/useAppPagesUi";
import { buildPriceRanges } from "@/lib/shop-filter-utils";
import type { Category, Product } from "@/types";
import type { ShopUiContent } from "@/types/app-pages-ui";
import { toast } from "sonner";

type UseShopProductListingOptions = {
  shop: ShopUiContent | null | undefined;
  lockedCategory?: string;
  initialSearch?: string;
  initialSort?: string;
  pageSize?: number;
  enabled?: boolean;
};

export function useShopProductListing({
  shop,
  lockedCategory,
  initialSearch = "",
  initialSort,
  pageSize = 8,
  enabled = true,
}: UseShopProductListingOptions) {
  const sortOptions = useMemo(
    () => (shop?.sortOptions ?? []).filter((o) => o.value && uiLabel(o.label)),
    [shop?.sortOptions],
  );
  const validSorts = useMemo(() => sortOptions.map((o) => o.value), [sortOptions]);
  const defaultSort = validSorts.includes("featured")
    ? "featured"
    : validSorts[0] ?? "featured";

  const priceRanges = useMemo(
    () => buildPriceRanges(shop?.priceRangeOptions),
    [shop?.priceRangeOptions],
  );

  const filterCategoryTitle = uiLabel(shop?.filterCategoryTitle);
  const filterPriceTitle = uiLabel(shop?.filterPriceTitle);
  const initialExpanded = [filterCategoryTitle, filterPriceTitle].filter(Boolean) as string[];

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<string[]>([]);
  const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedFits, setSelectedFits] = useState<string[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
  const [expandedSections, setExpandedSections] = useState<string[]>(initialExpanded);
  const [sortBy, setSortBy] = useState(
    initialSort && validSorts.includes(initialSort) ? initialSort : defaultSort,
  );
  const [gridDensity, setGridDensity] = useState<"comfortable" | "compact">("comfortable");
  const [showFilters, setShowFilters] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [apiCategories, setApiCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);

  const observerTarget = useRef<HTMLDivElement>(null);
  const pageRef = useRef(1);
  const isFetchingRef = useRef(false);

  const resolvedCategory = lockedCategory || selectedCategories[0] || undefined;

  const buildParams = (pageNum: number): ProductsFilterParams => ({
    page: pageNum,
    limit: pageSize,
    search: searchQuery || undefined,
    category: resolvedCategory,
    minPrice:
      selectedPriceRanges.length > 0
        ? Math.min(
            ...selectedPriceRanges.map((r) => priceRanges.find((p) => p.value === r)?.min ?? 0),
          )
        : undefined,
    maxPrice:
      selectedPriceRanges.length > 0 &&
      !selectedPriceRanges.some((r) => priceRanges.find((p) => p.value === r)?.max === null)
        ? Math.max(
            ...selectedPriceRanges.map((r) => priceRanges.find((p) => p.value === r)?.max ?? 0),
          )
        : undefined,
    minRating: selectedRatings.length > 0 ? Math.min(...selectedRatings) : undefined,
    color: selectedColors[0] || undefined,
    size: selectedSizes[0] || undefined,
    tag: selectedGenders[0] || undefined,
    fit: selectedFits[0] || undefined,
    material: selectedMaterials[0] || undefined,
    season: selectedSeasons[0] || undefined,
    sort: sortBy,
  });

  const filterDepsKey = [
    enabled,
    searchQuery,
    lockedCategory,
    selectedCategories.join(","),
    selectedPriceRanges.join(","),
    selectedRatings.join(","),
    selectedGenders.join(","),
    selectedColors.join(","),
    selectedSizes.join(","),
    selectedFits.join(","),
    selectedMaterials.join(","),
    selectedSeasons.join(","),
    sortBy,
    pageSize,
  ].join("|");

  useEffect(() => {
    if (!enabled) return;

    const load = async () => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setIsLoading(true);
      pageRef.current = 1;
      try {
        const response = await getProducts(buildParams(1));
        setAllProducts(response.items);
        setTotalProducts(response.total);
        setHasMore(response.items.length >= pageSize && pageSize < response.total);
        pageRef.current = 1;
      } catch {
        if (uiLabel(shop?.productsLoadError)) {
          toast.error(shop!.productsLoadError!);
        }
        setAllProducts([]);
        setHasMore(false);
      } finally {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterDepsKey]);

  useEffect(() => {
    const fetchCategoriesData = async () => {
      try {
        const data = await getCategories();
        setApiCategories(data);
      } catch {
        if (uiLabel(shop?.categoriesLoadError)) {
          toast.error(shop!.categoriesLoadError!);
        }
      }
    };
    fetchCategoriesData();
  }, [shop?.categoriesLoadError]);

  useEffect(() => {
    if (!enabled) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries[0].isIntersecting || !hasMore || isLoading || isFetchingRef.current) return;
        isFetchingRef.current = true;
        const nextPage = pageRef.current + 1;
        setIsLoading(true);
        try {
          const response = await getProducts(buildParams(nextPage));
          if (response.items.length > 0) {
            setAllProducts((prev) => [...prev, ...response.items]);
            pageRef.current = nextPage;
          }
          setTotalProducts(response.total);
          setHasMore(response.items.length >= pageSize && nextPage * pageSize < response.total);
        } catch {
          setHasMore(false);
        } finally {
          setIsLoading(false);
          isFetchingRef.current = false;
        }
      },
      { threshold: 0.1 },
    );

    const target = observerTarget.current;
    if (target) observer.observe(target);
    return () => {
      if (target) observer.unobserve(target);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, hasMore, isLoading, filterDepsKey]);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section],
    );
  };

  const toggleList = (current: string[], value: string, setter: (next: string[]) => void) => {
    setter(current.includes(value) ? current.filter((v) => v !== value) : [...current, value]);
  };

  const toggleCategory = (category: string) => {
    if (lockedCategory) return;
    toggleList(selectedCategories, category, setSelectedCategories);
  };

  const toggleGender = (value: string) => toggleList(selectedGenders, value, setSelectedGenders);
  const toggleSize = (value: string) => toggleList(selectedSizes, value, setSelectedSizes);
  const toggleColor = (value: string) => toggleList(selectedColors, value, setSelectedColors);
  const toggleFit = (value: string) => toggleList(selectedFits, value, setSelectedFits);
  const toggleMaterial = (value: string) =>
    toggleList(selectedMaterials, value, setSelectedMaterials);
  const toggleSeason = (value: string) => toggleList(selectedSeasons, value, setSelectedSeasons);
  const togglePriceRange = (value: string) =>
    toggleList(selectedPriceRanges, value, setSelectedPriceRanges);
  const toggleRating = (rating: number) => {
    setSelectedRatings(
      selectedRatings.includes(rating)
        ? selectedRatings.filter((r) => r !== rating)
        : [...selectedRatings, rating],
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    if (!lockedCategory) setSelectedCategories([]);
    setSelectedPriceRanges([]);
    setSelectedRatings([]);
    setSelectedGenders([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedFits([]);
    setSelectedMaterials([]);
    setSelectedSeasons([]);
    setSortBy(defaultSort);
  };

  const hasActiveFilters =
    (!lockedCategory && selectedCategories.length > 0) ||
    selectedPriceRanges.length > 0 ||
    selectedRatings.length > 0 ||
    selectedGenders.length > 0 ||
    selectedSizes.length > 0 ||
    selectedColors.length > 0 ||
    selectedFits.length > 0 ||
    selectedMaterials.length > 0 ||
    selectedSeasons.length > 0;

  const getPriceRangeLabel = (value: string) =>
    priceRanges.find((r) => r.value === value)?.label ?? value;

  const activeFilterChips: { key: string; label: string; onRemove: () => void }[] = [
    ...(!lockedCategory
      ? selectedCategories.map((cat) => ({
          key: `cat-${cat}`,
          label: cat,
          onRemove: () => toggleCategory(cat),
        }))
      : []),
    ...selectedGenders.map((g) => ({
      key: `gender-${g}`,
      label: g,
      onRemove: () => toggleGender(g),
    })),
    ...selectedSizes.map((s) => ({
      key: `size-${s}`,
      label: s,
      onRemove: () => toggleSize(s),
    })),
    ...selectedColors.map((c) => ({
      key: `color-${c}`,
      label: c,
      onRemove: () => toggleColor(c),
    })),
    ...selectedFits.map((f) => ({
      key: `fit-${f}`,
      label: f,
      onRemove: () => toggleFit(f),
    })),
    ...selectedMaterials.map((m) => ({
      key: `material-${m}`,
      label: m,
      onRemove: () => toggleMaterial(m),
    })),
    ...selectedSeasons.map((s) => ({
      key: `season-${s}`,
      label: s,
      onRemove: () => toggleSeason(s),
    })),
    ...selectedPriceRanges.map((range) => ({
      key: `price-${range}`,
      label: getPriceRangeLabel(range),
      onRemove: () => togglePriceRange(range),
    })),
    ...selectedRatings.map((rating) => ({
      key: `rating-${rating}`,
      label: `${rating}+`,
      onRemove: () => toggleRating(rating),
    })),
  ];

  const productCount = totalProducts > 0 ? totalProducts : allProducts.length;

  const filtersPanelProps = {
    shop,
    categories: apiCategories,
    hideCategoryFilter: Boolean(lockedCategory),
    expandedSections,
    onToggleSection: toggleSection,
    selectedCategories,
    selectedGenders,
    selectedSizes,
    selectedColors,
    selectedFits,
    selectedMaterials,
    selectedSeasons,
    selectedPriceRanges,
    priceRanges,
    onToggleCategory: toggleCategory,
    onToggleGender: toggleGender,
    onToggleSize: toggleSize,
    onToggleColor: toggleColor,
    onToggleFit: toggleFit,
    onToggleMaterial: toggleMaterial,
    onToggleSeason: toggleSeason,
    onTogglePriceRange: togglePriceRange,
    onClearFilters: clearFilters,
    hasActiveFilters,
  };

  return {
    products: allProducts,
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
  };
}
