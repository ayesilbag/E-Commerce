export type LabeledOptionForm = {
  value: string;
  label: string;
};

export type ShopSettingsForm = {
  filtersButtonLabel: string;
  clearFiltersLabel: string;
  sortLabel: string;
  resultsLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  sortOptions: LabeledOptionForm[];
  filterCategoryTitle: string;
  filterGenderTitle: string;
  genderOptionsText: string;
  filterSizeTitle: string;
  sizeOptionsText: string;
  filterColorTitle: string;
  colorOptionsText: string;
  filterPriceTitle: string;
  priceRangeOptions: LabeledOptionForm[];
  filterFitTitle: string;
  fitOptionsText: string;
  filterMaterialTitle: string;
  materialOptionsText: string;
  filterSeasonTitle: string;
  seasonOptionsText: string;
};

export const emptyLabeledOption = (): LabeledOptionForm => ({ value: '', label: '' });

export function emptyShopSettingsForm(): ShopSettingsForm {
  return {
    filtersButtonLabel: 'Filtreler',
    clearFiltersLabel: 'Filtreleri Temizle',
    sortLabel: 'Sırala',
    resultsLabel: 'ürün',
    emptyTitle: 'Ürün bulunamadı',
    emptyDescription: '',
    sortOptions: [
      { value: 'featured', label: 'Öne Çıkanlar' },
      { value: 'newest', label: 'En Yeniler' },
      { value: 'price-low', label: 'Fiyat: Düşükten Yükseğe' },
      { value: 'price-high', label: 'Fiyat: Yüksekten Düşüğe' },
      { value: 'discounted', label: 'İndirimli' },
    ],
    filterCategoryTitle: 'Kategori',
    filterGenderTitle: 'Cinsiyet',
    genderOptionsText: 'Kadın\nErkek\nUnisex',
    filterSizeTitle: 'Beden',
    sizeOptionsText: 'XS\nS\nM\nL\nXL',
    filterColorTitle: 'Renk',
    colorOptionsText: 'Siyah\nBeyaz\nMavi\nGri',
    filterPriceTitle: 'Fiyat',
    priceRangeOptions: [
      { value: '0-300', label: '₺300 Altı' },
      { value: '300-600', label: '₺300 - ₺600' },
      { value: '1000+', label: '₺1000 Üzeri' },
    ],
    filterFitTitle: '',
    fitOptionsText: '',
    filterMaterialTitle: '',
    materialOptionsText: '',
    filterSeasonTitle: '',
    seasonOptionsText: '',
  };
}

function linesToOptions(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function optionsToLines(options: unknown): string {
  if (!Array.isArray(options)) return '';
  return options.map((o) => String(o).trim()).filter(Boolean).join('\n');
}

function labeledOptionsFromApi(options: unknown): LabeledOptionForm[] {
  if (!Array.isArray(options)) return [];
  return options.map((o) => {
    if (o && typeof o === 'object') {
      const row = o as Record<string, unknown>;
      return {
        value: String(row.value ?? '').trim(),
        label: String(row.label ?? '').trim(),
      };
    }
    return emptyLabeledOption();
  });
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function mergeShopSettingsFromApi(appPagesUi?: Record<string, unknown> | null): ShopSettingsForm {
  const shop = (appPagesUi?.shop ?? {}) as Record<string, unknown>;
  const defaults = emptyShopSettingsForm();
  const sortOptions = labeledOptionsFromApi(shop.sortOptions);
  const priceRangeOptions = labeledOptionsFromApi(shop.priceRangeOptions);

  return {
    filtersButtonLabel: str(shop.filtersButtonLabel, defaults.filtersButtonLabel),
    clearFiltersLabel: str(shop.clearFiltersLabel, defaults.clearFiltersLabel),
    sortLabel: str(shop.sortLabel, defaults.sortLabel),
    resultsLabel: str(shop.resultsLabel, defaults.resultsLabel),
    emptyTitle: str(shop.emptyTitle, defaults.emptyTitle),
    emptyDescription: str(shop.emptyDescription, defaults.emptyDescription),
    sortOptions: sortOptions.length > 0 ? sortOptions : defaults.sortOptions,
    filterCategoryTitle: str(shop.filterCategoryTitle, defaults.filterCategoryTitle),
    filterGenderTitle: str(shop.filterGenderTitle, defaults.filterGenderTitle),
    genderOptionsText: optionsToLines(shop.genderOptions) || defaults.genderOptionsText,
    filterSizeTitle: str(shop.filterSizeTitle, defaults.filterSizeTitle),
    sizeOptionsText: optionsToLines(shop.sizeOptions) || defaults.sizeOptionsText,
    filterColorTitle: str(shop.filterColorTitle, defaults.filterColorTitle),
    colorOptionsText: optionsToLines(shop.colorOptions) || defaults.colorOptionsText,
    filterPriceTitle: str(shop.filterPriceTitle, defaults.filterPriceTitle),
    priceRangeOptions: priceRangeOptions.length > 0 ? priceRangeOptions : defaults.priceRangeOptions,
    filterFitTitle: str(shop.filterFitTitle),
    fitOptionsText: optionsToLines(shop.fitOptions),
    filterMaterialTitle: str(shop.filterMaterialTitle),
    materialOptionsText: optionsToLines(shop.materialOptions),
    filterSeasonTitle: str(shop.filterSeasonTitle),
    seasonOptionsText: optionsToLines(shop.seasonOptions),
  };
}

export function shopSettingsToApi(form: ShopSettingsForm): Record<string, unknown> {
  const trim = (s: string) => s.trim();
  const nullIfEmpty = (s: string) => (trim(s) ? trim(s) : null);

  const sortOptions = form.sortOptions
    .filter((o) => trim(o.value) && trim(o.label))
    .map((o) => ({ value: trim(o.value), label: trim(o.label) }));

  const priceRangeOptions = form.priceRangeOptions
    .filter((o) => trim(o.value) && trim(o.label))
    .map((o) => ({ value: trim(o.value), label: trim(o.label) }));

  return {
    filtersButtonLabel: nullIfEmpty(form.filtersButtonLabel),
    clearFiltersLabel: nullIfEmpty(form.clearFiltersLabel),
    sortLabel: nullIfEmpty(form.sortLabel),
    resultsLabel: nullIfEmpty(form.resultsLabel),
    emptyTitle: nullIfEmpty(form.emptyTitle),
    emptyDescription: nullIfEmpty(form.emptyDescription),
    sortOptions,
    filterCategoryTitle: nullIfEmpty(form.filterCategoryTitle),
    filterGenderTitle: nullIfEmpty(form.filterGenderTitle),
    genderOptions: linesToOptions(form.genderOptionsText),
    filterSizeTitle: nullIfEmpty(form.filterSizeTitle),
    sizeOptions: linesToOptions(form.sizeOptionsText),
    filterColorTitle: nullIfEmpty(form.filterColorTitle),
    colorOptions: linesToOptions(form.colorOptionsText),
    filterPriceTitle: nullIfEmpty(form.filterPriceTitle),
    priceRangeOptions,
    filterFitTitle: nullIfEmpty(form.filterFitTitle),
    fitOptions: linesToOptions(form.fitOptionsText),
    filterMaterialTitle: nullIfEmpty(form.filterMaterialTitle),
    materialOptions: linesToOptions(form.materialOptionsText),
    filterSeasonTitle: nullIfEmpty(form.filterSeasonTitle),
    seasonOptions: linesToOptions(form.seasonOptionsText),
  };
}

export function mergeAppPagesWithShopSettings(
  appPagesJson: string,
  shopSettings: ShopSettingsForm
): Record<string, unknown> | null {
  const trimmed = appPagesJson.trim();
  let base: Record<string, unknown> = {};
  if (trimmed) {
    try {
      base = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      base = {};
    }
  }
  return { ...base, shop: shopSettingsToApi(shopSettings) };
}
