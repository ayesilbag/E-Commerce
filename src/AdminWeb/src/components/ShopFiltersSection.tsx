import {
  emptyLabeledOption,
  type LabeledOptionForm,
  type ShopSettingsForm,
} from '../constants/storefront-shop-settings';

type Props = {
  form: ShopSettingsForm;
  onChange: (next: ShopSettingsForm) => void;
};

function patchList<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

function OptionRows({
  title,
  hint,
  rows,
  onChange,
  valuePlaceholder,
  labelPlaceholder,
}: {
  title: string;
  hint?: string;
  rows: LabeledOptionForm[];
  onChange: (rows: LabeledOptionForm[]) => void;
  valuePlaceholder: string;
  labelPlaceholder: string;
}) {
  return (
    <>
      <h5 className="site-settings-subtitle" style={{ marginTop: 16, marginBottom: 8 }}>
        {title}
      </h5>
      {hint && <p className="field-hint" style={{ marginBottom: 8 }}>{hint}</p>}
      {rows.map((row, index) => (
        <div
          key={index}
          className="form-grid card"
          style={{ gridTemplateColumns: '1fr 1fr auto', marginBottom: 8, padding: 12, alignItems: 'end' }}
        >
          <div className="field">
            <label>Değer (API)</label>
            <input
              value={row.value}
              onChange={(e) => onChange(patchList(rows, index, { value: e.target.value }))}
              placeholder={valuePlaceholder}
            />
          </div>
          <div className="field">
            <label>Etiket (mağazada görünen)</label>
            <input
              value={row.label}
              onChange={(e) => onChange(patchList(rows, index, { label: e.target.value }))}
              placeholder={labelPlaceholder}
            />
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          >
            Sil
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost" onClick={() => onChange([...rows, emptyLabeledOption()])}>
        + Satır ekle
      </button>
    </>
  );
}

function FilterGroupFields({
  titleLabel,
  titleValue,
  optionsLabel,
  optionsValue,
  optionsHint,
  onTitleChange,
  onOptionsChange,
}: {
  titleLabel: string;
  titleValue: string;
  optionsLabel: string;
  optionsValue: string;
  optionsHint: string;
  onTitleChange: (v: string) => void;
  onOptionsChange: (v: string) => void;
}) {
  return (
    <div className="card" style={{ padding: 16, marginBottom: 12 }}>
      <div className="field">
        <label>{titleLabel}</label>
        <input value={titleValue} onChange={(e) => onTitleChange(e.target.value)} placeholder="Boş bırakılırsa filtre gizlenir" />
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label>{optionsLabel}</label>
        <textarea
          rows={4}
          value={optionsValue}
          onChange={(e) => onOptionsChange(e.target.value)}
          placeholder="Her satıra bir seçenek"
          spellCheck={false}
        />
        <small className="field-hint">{optionsHint}</small>
      </div>
    </div>
  );
}

export default function ShopFiltersSection({ form, onChange }: Props) {
  const set = (patch: Partial<ShopSettingsForm>) => onChange({ ...form, ...patch });

  return (
    <>
      <h4 className="site-settings-subtitle">Mağaza — sıralama & filtreler</h4>
      <p className="field-hint" style={{ marginBottom: 16 }}>
        Mağaza sayfasındaki sıralama ve sol filtre paneli buradan yönetilir. Kategori listesi{' '}
        <strong>Kategoriler</strong> menüsünden gelir; burada yalnızca başlık metnini düzenlersiniz.
      </p>

      <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="field">
          <label>Filtreler butonu</label>
          <input value={form.filtersButtonLabel} onChange={(e) => set({ filtersButtonLabel: e.target.value })} />
        </div>
        <div className="field">
          <label>Temizle butonu</label>
          <input value={form.clearFiltersLabel} onChange={(e) => set({ clearFiltersLabel: e.target.value })} />
        </div>
        <div className="field">
          <label>Sıralama etiketi</label>
          <input value={form.sortLabel} onChange={(e) => set({ sortLabel: e.target.value })} />
        </div>
        <div className="field">
          <label>Sonuç etiketi</label>
          <input value={form.resultsLabel} onChange={(e) => set({ resultsLabel: e.target.value })} placeholder="ürün" />
        </div>
        <div className="field">
          <label>Boş liste başlığı</label>
          <input value={form.emptyTitle} onChange={(e) => set({ emptyTitle: e.target.value })} />
        </div>
        <div className="field">
          <label>Boş liste açıklaması</label>
          <input value={form.emptyDescription} onChange={(e) => set({ emptyDescription: e.target.value })} />
        </div>
      </div>

      <OptionRows
        title="Sıralama seçenekleri"
        hint="Değer: featured, newest, price-low, price-high, discounted, rating"
        rows={form.sortOptions}
        onChange={(sortOptions) => set({ sortOptions })}
        valuePlaceholder="featured"
        labelPlaceholder="Öne Çıkanlar"
      />

      <h4 className="site-settings-subtitle" style={{ marginTop: 24 }}>
        Filtre grupları
      </h4>

      <div className="card" style={{ padding: 16, marginBottom: 12 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Kategori filtresi başlığı</label>
          <input
            value={form.filterCategoryTitle}
            onChange={(e) => set({ filterCategoryTitle: e.target.value })}
            placeholder="Boş bırakılırsa filtre gizlenir"
          />
          <small className="field-hint">Seçenekler otomatik olarak aktif kategorilerden gelir.</small>
        </div>
      </div>

      <FilterGroupFields
        titleLabel="Cinsiyet filtresi başlığı"
        titleValue={form.filterGenderTitle}
        optionsLabel="Cinsiyet seçenekleri"
        optionsValue={form.genderOptionsText}
        optionsHint="Ürün etiketlerinde (tags) aynı değer bulunmalıdır."
        onTitleChange={(filterGenderTitle) => set({ filterGenderTitle })}
        onOptionsChange={(genderOptionsText) => set({ genderOptionsText })}
      />

      <FilterGroupFields
        titleLabel="Beden filtresi başlığı"
        titleValue={form.filterSizeTitle}
        optionsLabel="Beden seçenekleri"
        optionsValue={form.sizeOptionsText}
        optionsHint="Ürün varyantlarındaki beden alanı ile eşleşir."
        onTitleChange={(filterSizeTitle) => set({ filterSizeTitle })}
        onOptionsChange={(sizeOptionsText) => set({ sizeOptionsText })}
      />

      <FilterGroupFields
        titleLabel="Renk filtresi başlığı"
        titleValue={form.filterColorTitle}
        optionsLabel="Renk seçenekleri"
        optionsValue={form.colorOptionsText}
        optionsHint="Ürün varyantlarındaki renk alanı ile eşleşir."
        onTitleChange={(filterColorTitle) => set({ filterColorTitle })}
        onOptionsChange={(colorOptionsText) => set({ colorOptionsText })}
      />

      <div className="card" style={{ padding: 16, marginBottom: 12 }}>
        <div className="field">
          <label>Fiyat filtresi başlığı</label>
          <input
            value={form.filterPriceTitle}
            onChange={(e) => set({ filterPriceTitle: e.target.value })}
            placeholder="Boş bırakılırsa filtre gizlenir"
          />
        </div>
        <OptionRows
          title="Fiyat aralıkları"
          hint="Değer: 0-300, 300-600 veya 1000+ formatında"
          rows={form.priceRangeOptions}
          onChange={(priceRangeOptions) => set({ priceRangeOptions })}
          valuePlaceholder="0-300"
          labelPlaceholder="₺300 Altı"
        />
      </div>

      <FilterGroupFields
        titleLabel="Kalıp filtresi başlığı (isteğe bağlı)"
        titleValue={form.filterFitTitle}
        optionsLabel="Kalıp seçenekleri"
        optionsValue={form.fitOptionsText}
        optionsHint="Ürün varyantlarındaki kalıp (fit) alanı ile eşleşir."
        onTitleChange={(filterFitTitle) => set({ filterFitTitle })}
        onOptionsChange={(fitOptionsText) => set({ fitOptionsText })}
      />

      <FilterGroupFields
        titleLabel="Kumaş filtresi başlığı (isteğe bağlı)"
        titleValue={form.filterMaterialTitle}
        optionsLabel="Kumaş seçenekleri"
        optionsValue={form.materialOptionsText}
        optionsHint="Ürün varyantlarındaki kumaş alanı ile eşleşir."
        onTitleChange={(filterMaterialTitle) => set({ filterMaterialTitle })}
        onOptionsChange={(materialOptionsText) => set({ materialOptionsText })}
      />

      <FilterGroupFields
        titleLabel="Mevsim filtresi başlığı (isteğe bağlı)"
        titleValue={form.filterSeasonTitle}
        optionsLabel="Mevsim seçenekleri"
        optionsValue={form.seasonOptionsText}
        optionsHint="Ürün varyantlarındaki mevsim alanı ile eşleşir."
        onTitleChange={(filterSeasonTitle) => set({ filterSeasonTitle })}
        onOptionsChange={(seasonOptionsText) => set({ seasonOptionsText })}
      />
    </>
  );
}
