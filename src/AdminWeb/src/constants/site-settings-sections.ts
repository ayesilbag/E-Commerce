/** Mağaza sayfa akışıyla aynı sırada — admin site ayarları navigasyonu */
export const SITE_SETTINGS_SECTIONS = [
  { id: 'genel', label: 'Genel', path: '—', shortDesc: 'UI kodu ve yönetim ayarları' },
  { id: 'marka-tema', label: 'Marka & Tema', path: '—', shortDesc: 'Logo, favicon ve renkler' },
  { id: 'seo-genel', label: 'SEO (Genel)', path: '<head>', shortDesc: 'Varsayılan meta ve OG görseli' },
  { id: 'navbar', label: 'Navbar', path: 'Tüm sayfalar', shortDesc: 'Üst menü metinleri' },
  { id: 'anasayfa', label: 'Anasayfa', path: '/', shortDesc: 'Hero, kampanyalar, ürün rafları' },
  { id: 'magaza-sayfalari', label: 'Mağaza & Sayfalar', path: '/shop …', shortDesc: 'Filtreler, sıralama, sayfa metinleri' },
  { id: 'iletisim', label: 'İletişim', path: '/contact', shortDesc: 'Adres, telefon, form metinleri' },
  { id: 'yasal', label: 'Yasal Sayfalar', path: '/about …', shortDesc: 'KVKK, mesafeli satış vb.' },
  { id: 'sepet-odeme', label: 'Sepet & Ödeme', path: '/checkout …', shortDesc: 'Ödeme onayı ve iyzico logosu' },
  { id: 'footer', label: 'Footer', path: 'Alt bilgi', shortDesc: 'Alt menü ve sosyal medya' },
  { id: 'diger', label: '404 & Diğer', path: '*', shortDesc: 'Bulunamayan sayfa metinleri' },
] as const;

export type SiteSettingsSectionId = (typeof SITE_SETTINGS_SECTIONS)[number]['id'];

export const SITE_SETTINGS_GROUPS = [
  {
    id: 'setup',
    label: 'Kurulum',
    sections: ['genel', 'marka-tema', 'seo-genel'] as SiteSettingsSectionId[],
  },
  {
    id: 'content',
    label: 'Sayfa İçerikleri',
    sections: ['navbar', 'anasayfa', 'magaza-sayfalari', 'iletisim', 'footer', 'diger'] as SiteSettingsSectionId[],
  },
  {
    id: 'legal',
    label: 'Yasal & Ödeme',
    sections: ['yasal', 'sepet-odeme'] as SiteSettingsSectionId[],
  },
] as const;

export function getSectionIndex(id: SiteSettingsSectionId): number {
  return SITE_SETTINGS_SECTIONS.findIndex((s) => s.id === id);
}

export function getAdjacentSection(id: SiteSettingsSectionId, direction: 'prev' | 'next'): SiteSettingsSectionId | null {
  const index = getSectionIndex(id);
  const next = direction === 'next' ? index + 1 : index - 1;
  if (next < 0 || next >= SITE_SETTINGS_SECTIONS.length) return null;
  return SITE_SETTINGS_SECTIONS[next].id;
}

export function parseSectionFromHash(hash: string): SiteSettingsSectionId | null {
  const id = hash.replace(/^#/, '');
  return SITE_SETTINGS_SECTIONS.some((s) => s.id === id) ? (id as SiteSettingsSectionId) : null;
}
