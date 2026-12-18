import { useMemo, useState } from 'react';
import { validateAppPagesJson } from '../constants/storefront-app-pages';

type Props = {
  value: string;
  onChange: (next: string) => void;
};

export default function AppPagesUiSection({ value, onChange }: Props) {
  const [parseError, setParseError] = useState<string | null>(null);

  const error = useMemo(() => validateAppPagesJson(value), [value]);

  const handleChange = (next: string) => {
    onChange(next);
    setParseError(validateAppPagesJson(next));
  };

  return (
    <>
      <p className="field-hint" style={{ marginBottom: 12 }}>
        Giriş, sepet, ödeme ve diğer sayfa metinleri. Mağaza filtreleri ve sıralama yukarıdaki
        formdan yönetilir; kayıtta <code>shop</code> bloğu forma göre güncellenir.
      </p>
      <div className="field">
        <label htmlFor="app-pages-json">AppPagesUi JSON</label>
        <textarea
          id="app-pages-json"
          rows={18}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder='{ "global": { "loadingLabel": "Yükleniyor..." }, ... }'
          spellCheck={false}
          style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12 }}
        />
        {(parseError || error) && (
          <p className="field-hint" style={{ color: 'var(--danger, #c62828)' }}>
            JSON hatası: {parseError || error}
          </p>
        )}
      </div>
    </>
  );
}
