import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, uploadImage } from '../api/client';
import PageHeader from '../components/PageHeader';
import ImageUploadField from '../components/ImageUploadField';
import {
  getAdjacentSection,
  parseSectionFromHash,
  type SiteSettingsSectionId,
} from '../constants/site-settings-sections';
import { emptyPageSeoRows, mergePageSeoFromApi, type PageSeoFormRow } from '../constants/storefront-pages';
import {
  emptyStorefrontContentForm,
  mergeStorefrontContentFromApi,
  storefrontContentToApi,
  type StorefrontContentApi,
} from '../constants/storefront-content';
import StorefrontContentSection from '../components/StorefrontContentSection';
import SiteSettingsSection from '../components/SiteSettingsSection';
import SiteSettingsSectionNav from '../components/SiteSettingsSectionNav';
import SiteUiCopySection from '../components/SiteUiCopySection';
import AppPagesUiSection from '../components/AppPagesUiSection';
import ShopFiltersSection from '../components/ShopFiltersSection';
import PageSeoFields from '../components/PageSeoFields';

type SocialLinks = {
  facebook?: string;
  twitter?: string;
  instagram?: string;
  youTube?: string;
};

type PaymentCompliance = {
  aboutPageTitle?: string | null;
  aboutPageContent?: string | null;
  deliveryReturnsPageTitle?: string | null;
  deliveryReturnsPageContent?: string | null;
  privacyPolicyPageTitle?: string | null;
  privacyPolicyPageContent?: string | null;
  distanceSellingAgreementPageTitle?: string | null;
  distanceSellingAgreementPageContent?: string | null;
  preInformationFormPageTitle?: string | null;
  preInformationFormPageContent?: string | null;
  kvkkPageTitle?: string | null;
  kvkkPageContent?: string | null;
  notificationConsentTitle?: string | null;
  notificationConsentContent?: string | null;
  iyzicoPayLogoUrl?: string | null;
};

const LEGAL_PAGE_FIELDS = [
  { key: 'aboutPage', label: 'Hakkımızda', slug: 'hakkimizda', storePath: '/about', seoPageKey: 'about', field: 'aboutPageContent' as const, titleField: 'aboutPageTitle' as const },
  { key: 'preInformation', label: 'Ön bilgilendirme formu', slug: 'on-bilgilendirme-formu', storePath: '/pre-information', seoPageKey: 'pre-information', field: 'preInformationFormPageContent' as const, titleField: 'preInformationFormPageTitle' as const },
  { key: 'deliveryReturns', label: 'Teslimat ve iade şartları', slug: 'teslimat-ve-iade', storePath: '/delivery-returns', seoPageKey: 'delivery-returns', field: 'deliveryReturnsPageContent' as const, titleField: 'deliveryReturnsPageTitle' as const },
  { key: 'privacyPolicy', label: 'Gizlilik sözleşmesi', slug: 'gizlilik', storePath: '/privacy', seoPageKey: 'privacy', field: 'privacyPolicyPageContent' as const, titleField: 'privacyPolicyPageTitle' as const },
  { key: 'distanceSelling', label: 'Mesafeli satış sözleşmesi', slug: 'mesafeli-satis', storePath: '/distance-selling', seoPageKey: 'distance-selling', field: 'distanceSellingAgreementPageContent' as const, titleField: 'distanceSellingAgreementPageTitle' as const },
  { key: 'kvkk', label: 'Kişisel Verilerin Korunması', slug: 'kisisel-verilerin-korunmasi', storePath: '/kvkk', seoPageKey: 'kvkk', field: 'kvkkPageContent' as const, titleField: 'kvkkPageTitle' as const },
];

type PaymentComplianceItem = {
  key: string;
  label: string;
  met: boolean;
};

type PaymentComplianceStatus = {
  completed: number;
  total: number;
  items: PaymentComplianceItem[];
};

type SiteTheme = {
  primaryLight?: string | null;
  primaryDark?: string | null;
  fontFamily?: string | null;
};

type SiteSeo = {
  defaultTitle?: string | null;
  defaultDescription?: string | null;
  defaultKeywords?: string | null;
  ogImageUrl?: string | null;
  twitterHandle?: string | null;
  pages?: Array<{
    pageKey: string;
    label: string;
    path: string;
    title?: string | null;
    description?: string | null;
    keywords?: string | null;
    ogImageUrl?: string | null;
  }>;
};

type ApiSiteSettings = {
  id: string;
  code: string;
  name: string;
  siteName: string;
  domain?: string;
  logoUrl?: string;
  faviconUrl?: string;
  address?: string;
  emails: string[];
  phones: string[];
  workingHours: string[];
  socialLinks: SocialLinks;
  paymentCompliance?: PaymentCompliance;
  paymentComplianceStatus?: PaymentComplianceStatus;
  theme?: SiteTheme | null;
  seo?: SiteSeo | null;
  storefrontContent?: StorefrontContentApi | null;
  isActive: boolean;
  isDefault: boolean;
};

const emptyForm = {
  code: '',
  name: '',
  siteName: '',
  domain: '',
  logoUrl: '',
  faviconUrl: '',
  address: '',
  emailsText: '',
  phonesText: '',
  workingHoursText: '',
  facebook: '',
  twitter: '',
  instagram: '',
  youTube: '',
  aboutPageTitle: '',
  aboutPageContent: '',
  deliveryReturnsPageTitle: '',
  deliveryReturnsPageContent: '',
  privacyPolicyPageTitle: '',
  privacyPolicyPageContent: '',
  distanceSellingAgreementPageTitle: '',
  distanceSellingAgreementPageContent: '',
  preInformationFormPageTitle: '',
  preInformationFormPageContent: '',
  kvkkPageTitle: '',
  kvkkPageContent: '',
  notificationConsentTitle: '',
  notificationConsentContent: '',
  iyzicoPayLogoUrl: '',
  themePrimaryLight: '#8B5CF6',
  themePrimaryDark: '#A78BFA',
  themeFontFamily: '',
  seoDefaultTitle: '',
  seoDefaultDescription: '',
  seoDefaultKeywords: '',
  seoOgImageUrl: '',
  seoTwitterHandle: '',
  pageSeo: emptyPageSeoRows(),
  storefrontContent: emptyStorefrontContentForm(),
  isActive: true,
  isDefault: false,
};

const IYZICO_LOGO_DOWNLOAD_URL = 'https://www.iyzico.com';

function buildComplianceStatus(form: typeof emptyForm): PaymentComplianceStatus {
  const pageItems = LEGAL_PAGE_FIELDS.map((p) => ({
    key: p.key,
    label: p.label,
    met: Boolean(form[p.titleField].trim()) && Boolean(form[p.field].trim()),
  }));
  const items: PaymentComplianceItem[] = [
    ...pageItems,
    { key: 'iyzicoLogo', label: 'iyzico ile Öde logosu', met: Boolean(form.iyzicoPayLogoUrl.trim()) },
  ];
  const completed = items.filter((i) => i.met).length;
  return { completed, total: items.length, items };
}

function linesToList(text: string) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean);
}

function listToLines(items: string[]) {
  return items.join('\n');
}

function mapFromApi(data: ApiSiteSettings) {
  return {
    code: data.code ?? '',
    name: data.name ?? '',
    siteName: data.siteName ?? '',
    domain: data.domain ?? '',
    logoUrl: data.logoUrl ?? '',
    faviconUrl: data.faviconUrl ?? '',
    address: data.address ?? '',
    emailsText: listToLines(data.emails ?? []),
    phonesText: listToLines(data.phones ?? []),
    workingHoursText: listToLines(data.workingHours ?? []),
    facebook: data.socialLinks?.facebook ?? '',
    twitter: data.socialLinks?.twitter ?? '',
    instagram: data.socialLinks?.instagram ?? '',
    youTube: data.socialLinks?.youTube ?? '',
    aboutPageTitle: data.paymentCompliance?.aboutPageTitle ?? '',
    aboutPageContent: data.paymentCompliance?.aboutPageContent ?? '',
    deliveryReturnsPageTitle: data.paymentCompliance?.deliveryReturnsPageTitle ?? '',
    deliveryReturnsPageContent: data.paymentCompliance?.deliveryReturnsPageContent ?? '',
    privacyPolicyPageTitle: data.paymentCompliance?.privacyPolicyPageTitle ?? '',
    privacyPolicyPageContent: data.paymentCompliance?.privacyPolicyPageContent ?? '',
    distanceSellingAgreementPageTitle: data.paymentCompliance?.distanceSellingAgreementPageTitle ?? '',
    distanceSellingAgreementPageContent: data.paymentCompliance?.distanceSellingAgreementPageContent ?? '',
    preInformationFormPageTitle: data.paymentCompliance?.preInformationFormPageTitle ?? '',
    preInformationFormPageContent: data.paymentCompliance?.preInformationFormPageContent ?? '',
    kvkkPageTitle: data.paymentCompliance?.kvkkPageTitle ?? '',
    kvkkPageContent: data.paymentCompliance?.kvkkPageContent ?? '',
    notificationConsentTitle: data.paymentCompliance?.notificationConsentTitle ?? '',
    notificationConsentContent: data.paymentCompliance?.notificationConsentContent ?? '',
    iyzicoPayLogoUrl: data.paymentCompliance?.iyzicoPayLogoUrl ?? '',
    themePrimaryLight: data.theme?.primaryLight ?? '#8B5CF6',
    themePrimaryDark: data.theme?.primaryDark ?? '#A78BFA',
    themeFontFamily: data.theme?.fontFamily ?? '',
    seoDefaultTitle: data.seo?.defaultTitle ?? '',
    seoDefaultDescription: data.seo?.defaultDescription ?? '',
    seoDefaultKeywords: data.seo?.defaultKeywords ?? '',
    seoOgImageUrl: data.seo?.ogImageUrl ?? '',
    seoTwitterHandle: data.seo?.twitterHandle ?? '',
    pageSeo: mergePageSeoFromApi(data.seo?.pages),
    storefrontContent: mergeStorefrontContentFromApi(data.storefrontContent),
    isActive: data.isActive ?? true,
    isDefault: data.isDefault ?? false,
  };
}

export default function SiteSettingsFormPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<SiteSettingsSectionId>(() => {
    return parseSectionFromHash(window.location.hash) ?? 'genel';
  });

  const goToSection = useCallback((sectionId: SiteSettingsSectionId) => {
    setActiveSection(sectionId);
    window.history.replaceState(null, '', `#${sectionId}`);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const section = parseSectionFromHash(window.location.hash);
      if (section) setActiveSection(section);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (isNew || !id) return;

    setLoading(true);
    api<{ success: boolean; data: ApiSiteSettings }>(`/api/admin/site-settings/${id}`)
      .then((res) => setForm(mapFromApi(res.data)))
      .catch((err) => setError(err instanceof Error ? err.message : 'Kayıt alınamadı'))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const onUpload = async (
    file: File,
    field: 'logoUrl' | 'faviconUrl' | 'iyzicoPayLogoUrl' | 'seoOgImageUrl',
  ) => {
    const result = await uploadImage(file, 'site');
    setForm((prev) => ({ ...prev, [field]: result.url }));
  };

  const updatePageSeo = (pageKey: string, patch: Partial<PageSeoFormRow>) => {
    setForm((prev) => ({
      ...prev,
      pageSeo: prev.pageSeo.map((p) => (p.pageKey === pageKey ? { ...p, ...patch } : p)),
    }));
  };

  const complianceStatus = buildComplianceStatus(form);
  const prevSection = getAdjacentSection(activeSection, 'prev');
  const nextSection = getAdjacentSection(activeSection, 'next');
  const complianceComplete = complianceStatus.completed === complianceStatus.total;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const body = {
      code: form.code || null,
      name: form.name,
      siteName: form.siteName,
      domain: form.domain || null,
      logoUrl: form.logoUrl || null,
      faviconUrl: form.faviconUrl || null,
      address: form.address || null,
      emails: linesToList(form.emailsText),
      phones: linesToList(form.phonesText),
      workingHours: linesToList(form.workingHoursText),
      socialLinks: {
        facebook: form.facebook || null,
        twitter: form.twitter || null,
        instagram: form.instagram || null,
        youTube: form.youTube || null,
      },
      paymentCompliance: {
        aboutPageTitle: form.aboutPageTitle || null,
        aboutPageContent: form.aboutPageContent || null,
        deliveryReturnsPageTitle: form.deliveryReturnsPageTitle || null,
        deliveryReturnsPageContent: form.deliveryReturnsPageContent || null,
        privacyPolicyPageTitle: form.privacyPolicyPageTitle || null,
        privacyPolicyPageContent: form.privacyPolicyPageContent || null,
        distanceSellingAgreementPageTitle: form.distanceSellingAgreementPageTitle || null,
        distanceSellingAgreementPageContent: form.distanceSellingAgreementPageContent || null,
        preInformationFormPageTitle: form.preInformationFormPageTitle || null,
        preInformationFormPageContent: form.preInformationFormPageContent || null,
        kvkkPageTitle: form.kvkkPageTitle || null,
        kvkkPageContent: form.kvkkPageContent || null,
        notificationConsentTitle: form.notificationConsentTitle || null,
        notificationConsentContent: form.notificationConsentContent || null,
        iyzicoPayLogoUrl: form.iyzicoPayLogoUrl || null,
      },
      theme: {
        primaryLight: form.themePrimaryLight || null,
        primaryDark: form.themePrimaryDark || null,
        fontFamily: form.themeFontFamily || null,
      },
      seo: {
        defaultTitle: form.seoDefaultTitle || null,
        defaultDescription: form.seoDefaultDescription || null,
        defaultKeywords: form.seoDefaultKeywords || null,
        ogImageUrl: form.seoOgImageUrl || null,
        twitterHandle: form.seoTwitterHandle || null,
        pages: form.pageSeo.map((p) => ({
          pageKey: p.pageKey,
          label: p.label,
          path: p.path,
          title: p.title || null,
          description: p.description || null,
          keywords: p.keywords || null,
          ogImageUrl: p.ogImageUrl || null,
        })),
      },
      storefrontContent: storefrontContentToApi(form.storefrontContent),
      isActive: form.isActive,
      isDefault: form.isDefault,
    };

    try {
      if (isNew) {
        await api('/api/admin/site-settings', {
          method: 'POST',
          body: JSON.stringify(body),
        });
      } else {
        await api(`/api/admin/site-settings/${id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
      }
      navigate('/site-settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title={isNew ? 'Yeni UI' : 'UI Düzenle'} subtitle="Mağaza görünümü ve iletişim bilgileri" />
        <p className="loading-state">Yükleniyor…</p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={isNew ? 'Yeni UI' : form.name || 'UI Düzenle'}
        subtitle={
          isNew
            ? 'Mağaza vitrininiz için yeni bir UI profili oluşturun'
            : `${form.siteName || form.code} — site ayarlarını bölüm bölüm düzenleyin`
        }
        action={
          <Link to="/site-settings" className="btn btn-ghost">← Listeye dön</Link>
        }
      />

      {error && <div className="error-banner">{error}</div>}

      {!isNew && form.code && (
        <div className="site-settings-overview card">
          <div className="site-settings-overview-brand">
            {form.logoUrl ? (
              <img src={form.logoUrl} alt="" className="site-settings-overview-logo" />
            ) : (
              <div className="site-settings-overview-logo-placeholder">{form.siteName?.charAt(0) ?? '?'}</div>
            )}
            <div>
              <strong className="site-settings-overview-name">{form.siteName || form.name}</strong>
              <div className="site-settings-overview-meta">
                <code className="site-settings-overview-code">{form.code}</code>
                {form.isActive ? (
                  <span className="badge badge-success">Aktif</span>
                ) : (
                  <span className="badge badge-muted">Pasif</span>
                )}
                {form.isDefault && <span className="badge">Varsayılan</span>}
              </div>
            </div>
          </div>
          <div className="site-settings-overview-stats">
            <div className={`site-settings-stat${complianceComplete ? ' complete' : ''}`}>
              <span className="site-settings-stat-value">
                {complianceStatus.completed}/{complianceStatus.total}
              </span>
              <span className="site-settings-stat-label">Ödeme uyumluluğu</span>
            </div>
            {form.domain && (
              <div className="site-settings-stat">
                <span className="site-settings-stat-value site-settings-stat-domain">{form.domain}</span>
                <span className="site-settings-stat-label">Domain</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="site-settings-layout">
        <SiteSettingsSectionNav activeSection={activeSection} onSectionChange={goToSection} />

        <form id="site-settings-form" className="card site-settings-form" onSubmit={onSubmit}>
          <div
            role="tabpanel"
            id={`panel-${activeSection}`}
            aria-labelledby={`tab-${activeSection}`}
            className="site-settings-panel"
          >
          {activeSection === 'genel' && (
          <SiteSettingsSection
            id="genel"
            title="Genel"
            description="UI kodu ve yönetim ayarları. Storefront .env dosyasındaki VITE_UI_CODE ile eşleşmelidir."
          >
            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              <div className="field">
                <label htmlFor="ui-code">UI kodu *</label>
                <input
                  id="ui-code"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
                  placeholder="bizdenalbizdensat"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  required
                  disabled={!isNew}
                />
                <small className="field-hint">Oluşturduktan sonra değiştirilemez.</small>
              </div>
              <div className="field">
                <label htmlFor="ui-name">Yönetim adı *</label>
                <input
                  id="ui-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Bizden Al Bizden Sat"
                  required
                />
              </div>
            </div>

            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginTop: 8 }}>
              <label className="checkbox-field">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Aktif
              </label>
              <label className="checkbox-field">
                <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
                Varsayılan UI (code belirtilmezse kullanılır)
              </label>
            </div>

            {!isNew && form.code && (
              <p className="field-hint" style={{ marginTop: 12 }}>
                API endpoint: <code>GET /api/site-settings/{form.code}</code>
              </p>
            )}
          </SiteSettingsSection>
          )}

          {activeSection === 'marka-tema' && (
          <SiteSettingsSection
            id="marka-tema"
            title="Marka & Tema"
            description="Logo, favicon ve renk teması tüm sayfalarda kullanılır."
          >
            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              <div className="field">
                <label htmlFor="site-name">Site adı *</label>
                <input
                  id="site-name"
                  value={form.siteName}
                  onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                  placeholder="bizdenalbizdensat.com"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="domain">Domain</label>
                <input
                  id="domain"
                  value={form.domain}
                  onChange={(e) => setForm({ ...form, domain: e.target.value })}
                  placeholder="https://bizdenalbizdensat.com"
                />
              </div>
            </div>

            <div className="form-grid site-settings-brand-grid">
              <ImageUploadField
                label="Logo"
                value={form.logoUrl}
                onChange={(logoUrl) => setForm({ ...form, logoUrl })}
                onUpload={(file) => onUpload(file, 'logoUrl')}
                placeholder="veya logo URL girin"
                previewMaxHeight={56}
              />
              <ImageUploadField
                label="Favicon"
                value={form.faviconUrl}
                onChange={(faviconUrl) => setForm({ ...form, faviconUrl })}
                onUpload={(file) => onUpload(file, 'faviconUrl')}
                placeholder="veya favicon URL girin"
                previewMaxHeight={32}
                accept="image/*,.ico"
              />
            </div>

            <h4 className="site-settings-subtitle">Renk teması</h4>
            <p className="field-hint" style={{ marginBottom: 12 }}>
              Boş bırakırsanız varsayılan mor tema kullanılır.
            </p>
            <div className="form-grid site-settings-theme-grid">
              <div className="field">
                <label htmlFor="theme-primary-light">Açık tema ana rengi</label>
                <div className="site-settings-color-input">
                  <input
                    type="color"
                    id="theme-primary-light"
                    value={form.themePrimaryLight}
                    onChange={(e) => setForm({ ...form, themePrimaryLight: e.target.value })}
                  />
                  <input
                    value={form.themePrimaryLight}
                    onChange={(e) => setForm({ ...form, themePrimaryLight: e.target.value })}
                    placeholder="#8B5CF6"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="theme-primary-dark">Koyu tema ana rengi</label>
                <div className="site-settings-color-input">
                  <input
                    type="color"
                    id="theme-primary-dark"
                    value={form.themePrimaryDark}
                    onChange={(e) => setForm({ ...form, themePrimaryDark: e.target.value })}
                  />
                  <input
                    value={form.themePrimaryDark}
                    onChange={(e) => setForm({ ...form, themePrimaryDark: e.target.value })}
                    placeholder="#A78BFA"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="theme-font">Font ailesi</label>
                <input
                  id="theme-font"
                  value={form.themeFontFamily}
                  onChange={(e) => setForm({ ...form, themeFontFamily: e.target.value })}
                  placeholder="Inter, Poppins, Roboto …"
                />
                <small className="field-hint">Boş bırakılırsa Inter kullanılır.</small>
              </div>
            </div>

            {(form.themePrimaryLight || form.themePrimaryDark || form.logoUrl) && (
              <div className="site-settings-theme-preview">
                <div className="site-settings-theme-preview-bar" style={{ background: form.themePrimaryLight || '#8B5CF6' }}>
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="" />
                  ) : (
                    <span>{form.siteName || 'Mağaza'}</span>
                  )}
                  <span className="site-settings-theme-preview-btn" style={{ background: form.themePrimaryDark || form.themePrimaryLight }}>
                    Sepet
                  </span>
                </div>
                <div className="site-settings-theme-preview-swatches">
                  {form.themePrimaryLight && (
                    <span style={{ background: form.themePrimaryLight }}>Açık tema</span>
                  )}
                  {form.themePrimaryDark && (
                    <span style={{ background: form.themePrimaryDark }}>Koyu tema</span>
                  )}
                </div>
              </div>
            )}
          </SiteSettingsSection>
          )}

          {activeSection === 'seo-genel' && (
          <SiteSettingsSection
            id="seo-genel"
            title="SEO (Genel)"
            path="<head>"
            description="Tarayıcı sekmesi, arama motorları ve sosyal paylaşım için varsayılan meta değerleri."
          >
            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              <div className="field">
                <label htmlFor="seo-default-title">Varsayılan site başlığı</label>
                <input
                  id="seo-default-title"
                  value={form.seoDefaultTitle}
                  onChange={(e) => setForm({ ...form, seoDefaultTitle: e.target.value })}
                  placeholder="Bizdenalbizdensat — Online Alışveriş"
                />
              </div>
              <div className="field">
                <label htmlFor="seo-twitter">Twitter / X kullanıcı adı</label>
                <input
                  id="seo-twitter"
                  value={form.seoTwitterHandle}
                  onChange={(e) => setForm({ ...form, seoTwitterHandle: e.target.value })}
                  placeholder="@magaza"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="seo-default-description">Varsayılan meta açıklama</label>
              <textarea
                id="seo-default-description"
                rows={3}
                value={form.seoDefaultDescription}
                onChange={(e) => setForm({ ...form, seoDefaultDescription: e.target.value })}
                placeholder="Site geneli arama motoru açıklaması"
              />
            </div>

            <div className="field">
              <label htmlFor="seo-default-keywords">Varsayılan anahtar kelimeler</label>
              <input
                id="seo-default-keywords"
                value={form.seoDefaultKeywords}
                onChange={(e) => setForm({ ...form, seoDefaultKeywords: e.target.value })}
                placeholder="e-ticaret, alışveriş, online mağaza"
              />
            </div>

            <ImageUploadField
              label="Varsayılan OG görseli (sosyal paylaşım)"
              value={form.seoOgImageUrl}
              onChange={(seoOgImageUrl) => setForm({ ...form, seoOgImageUrl })}
              onUpload={(file) => onUpload(file, 'seoOgImageUrl')}
              placeholder="veya görsel URL"
              previewMaxHeight={80}
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'navbar' && (
          <SiteSettingsSection
            id="navbar"
            title="Navbar"
            path="Tüm sayfalar"
            description="Üst menü metinleri ve linkleri."
          >
            <SiteUiCopySection
              part="navbar"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'anasayfa' && (
          <SiteSettingsSection
            id="anasayfa"
            title="Anasayfa"
            path="/"
            description="Hero → güven bandı → kampanyalar → ürün rafları → bülten sırası mağazadaki anasayfa ile aynıdır."
          >
            <StorefrontContentSection
              part="home"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
            <PageSeoFields
              pages={form.pageSeo}
              pageKeys={['home']}
              onUpdate={updatePageSeo}
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'magaza-sayfalari' && (
          <SiteSettingsSection
            id="magaza-sayfalari"
            title="Mağaza & Uygulama Sayfaları"
            path="/shop, /product, /login …"
            description="Mağaza filtreleri ve sıralama aşağıdaki formdan; giriş, sepet vb. diğer sayfa metinleri JSON ile düzenlenir."
          >
            <ShopFiltersSection
              form={form.storefrontContent.shopSettings}
              onChange={(shopSettings) =>
                setForm((prev) => ({
                  ...prev,
                  storefrontContent: { ...prev.storefrontContent, shopSettings },
                }))
              }
            />
            <hr style={{ margin: '24px 0', border: 'none', borderTop: '1px solid var(--border, #e5e7eb)' }} />
            <h4 className="site-settings-subtitle">Diğer sayfa metinleri (JSON)</h4>
            <AppPagesUiSection
              value={form.storefrontContent.appPagesJson}
              onChange={(appPagesJson) =>
                setForm((prev) => ({
                  ...prev,
                  storefrontContent: { ...prev.storefrontContent, appPagesJson },
                }))
              }
            />
            <hr style={{ margin: '24px 0', border: 'none', borderTop: '1px solid var(--border, #e5e7eb)' }} />
            <PageSeoFields
              pages={form.pageSeo}
              pageKeys={['shop', 'login', 'register']}
              onUpdate={updatePageSeo}
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'iletisim' && (
          <SiteSettingsSection
            id="iletisim"
            title="İletişim"
            path="/contact"
            description="İletişim bilgileri footer ve iletişim sayfasında kullanılır."
          >
            <h4 className="site-settings-subtitle">İletişim bilgileri</h4>
            <div className="field">
              <label htmlFor="address">Adres</label>
              <textarea id="address" rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>

            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              <div className="field">
                <label htmlFor="emails">E-posta adresleri</label>
                <textarea id="emails" rows={4} value={form.emailsText} onChange={(e) => setForm({ ...form, emailsText: e.target.value })} placeholder={'info@example.com\ndestek@example.com'} />
                <small className="field-hint">Her satıra bir e-posta</small>
              </div>
              <div className="field">
                <label htmlFor="phones">Telefon numaraları</label>
                <textarea id="phones" rows={4} value={form.phonesText} onChange={(e) => setForm({ ...form, phonesText: e.target.value })} />
                <small className="field-hint">Her satıra bir telefon</small>
              </div>
              <div className="field">
                <label htmlFor="hours">Çalışma saatleri</label>
                <textarea id="hours" rows={4} value={form.workingHoursText} onChange={(e) => setForm({ ...form, workingHoursText: e.target.value })} />
                <small className="field-hint">Her satıra bir saat aralığı</small>
              </div>
            </div>

            <StorefrontContentSection
              part="contact"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
            <SiteUiCopySection
              part="contact"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
            <PageSeoFields
              pages={form.pageSeo}
              pageKeys={['contact']}
              onUpdate={updatePageSeo}
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'yasal' && (
          <SiteSettingsSection
            id="yasal"
            title="Yasal Sayfalar"
            path="/about, /privacy …"
            description={
              <>
                Yasal sayfa içerikleri admin&apos;den girilen HTML ile yayınlanır. Hazır metinler:{' '}
                <code>docs/LEGAL_PAGE_CONTENT.md</code>
              </>
            }
          >
            <div className={`site-settings-compliance${complianceComplete ? ' complete' : ''}`}>
              <div className="site-settings-compliance-header">
                <strong>Ödeme uyumluluğu</strong>
                <span className="site-settings-compliance-count">
                  {complianceStatus.completed}/{complianceStatus.total}
                </span>
              </div>
              <div className="site-settings-compliance-bar">
                <div
                  className="site-settings-compliance-fill"
                  style={{ width: `${(complianceStatus.completed / complianceStatus.total) * 100}%` }}
                />
              </div>
              <ul className="site-settings-compliance-list">
                {complianceStatus.items.map((item) => (
                  <li key={item.key} className={item.met ? 'met' : ''}>
                    <span className="site-settings-compliance-icon">{item.met ? '✓' : '○'}</span>
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>

            {LEGAL_PAGE_FIELDS.map((page, index) => (
              <details key={page.slug} open={index === 0} className="card site-settings-details site-settings-legal-page">
                <summary>
                  {page.label} <code>{page.storePath}</code>
                </summary>
                <div className="site-settings-details-body">
                  <div className="field">
                    <label htmlFor={`${page.slug}-title`}>Sayfa başlığı</label>
                    <input
                      id={`${page.slug}-title`}
                      value={form[page.titleField]}
                      onChange={(e) => setForm({ ...form, [page.titleField]: e.target.value })}
                      placeholder="Mağazada görünen sayfa başlığı"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={page.slug}>İçerik (HTML)</label>
                    <textarea
                      id={page.slug}
                      rows={8}
                      value={form[page.field]}
                      onChange={(e) => setForm({ ...form, [page.field]: e.target.value })}
                      placeholder={`${page.label} metnini girin. HTML veya düz metin.`}
                    />
                    {form.code && (
                      <small className="field-hint">
                        API: <code>/api/site-settings/{form.code}/legal-pages/{page.slug}/html</code>
                      </small>
                    )}
                  </div>
                  <PageSeoFields
                    pages={form.pageSeo}
                    pageKeys={[page.seoPageKey]}
                    onUpdate={updatePageSeo}
                    title="Bu sayfanın SEO"
                  />
                </div>
              </details>
            ))}

            <details open className="card site-settings-details site-settings-legal-page">
              <summary>
                Bildirim izni metni <code>modal</code>
              </summary>
              <div className="site-settings-details-body">
                <p className="field-hint" style={{ marginBottom: 12 }}>
                  Kayıt ekranındaki pazarlama izni onay kutusunda açılan modal içeriği.
                </p>
                <div className="field">
                  <label htmlFor="notification-consent-title">Başlık</label>
                  <input
                    id="notification-consent-title"
                    value={form.notificationConsentTitle}
                    onChange={(e) => setForm({ ...form, notificationConsentTitle: e.target.value })}
                    placeholder="Bildirim İzni"
                  />
                </div>
                <div className="field">
                  <label htmlFor="notification-consent-content">İçerik (HTML)</label>
                  <textarea
                    id="notification-consent-content"
                    rows={8}
                    value={form.notificationConsentContent}
                    onChange={(e) => setForm({ ...form, notificationConsentContent: e.target.value })}
                    placeholder="Ticari elektronik ileti onay metni"
                  />
                </div>
              </div>
            </details>

            <SiteUiCopySection
              part="legal"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'sepet-odeme' && (
          <SiteSettingsSection
            id="sepet-odeme"
            title="Sepet & Ödeme"
            path="/checkout, /orders …"
            description="Ödeme onay metinleri, iyzico logosu ve ilgili sayfa SEO."
          >
            <SiteUiCopySection
              part="checkout"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
            <PageSeoFields
              pages={form.pageSeo}
              pageKeys={['checkout', 'wishlist']}
              onUpdate={updatePageSeo}
            />

            <ImageUploadField
              label="iyzico ile Öde logosu"
              value={form.iyzicoPayLogoUrl}
              onChange={(iyzicoPayLogoUrl) => setForm({ ...form, iyzicoPayLogoUrl })}
              onUpload={(file) => onUpload(file, 'iyzicoPayLogoUrl')}
              placeholder="iyzico logo URL"
              previewMaxHeight={32}
              hint={
                <>
                  Resmi logoyu{' '}
                  <a href={IYZICO_LOGO_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
                    iyzico sitesinden
                  </a>{' '}
                  indirebilirsiniz.
                </>
              }
            />
          </SiteSettingsSection>
          )}

          {activeSection === 'footer' && (
          <SiteSettingsSection
            id="footer"
            title="Footer"
            path="Alt bilgi"
            description="Footer menüsü, açıklama metni ve sosyal medya linkleri."
          >
            <StorefrontContentSection
              part="footer"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />

            <h4 className="site-settings-subtitle">Sosyal medya</h4>
            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              <div className="field">
                <label htmlFor="facebook">Facebook</label>
                <input id="facebook" value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="twitter">X (Twitter)</label>
                <input id="twitter" value={form.twitter} onChange={(e) => setForm({ ...form, twitter: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="instagram">Instagram</label>
                <input id="instagram" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="youtube">YouTube</label>
                <input id="youtube" value={form.youTube} onChange={(e) => setForm({ ...form, youTube: e.target.value })} />
              </div>
            </div>
          </SiteSettingsSection>
          )}

          {activeSection === 'diger' && (
          <SiteSettingsSection
            id="diger"
            title="404 & Diğer"
            path="*"
            description="Bulunamayan sayfa metinleri."
          >
            <StorefrontContentSection
              part="not-found"
              form={form.storefrontContent}
              onChange={(storefrontContent) => setForm((prev) => ({ ...prev, storefrontContent }))}
            />
          </SiteSettingsSection>
          )}
          </div>

          <div className="site-settings-panel-nav">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!prevSection}
              onClick={() => prevSection && goToSection(prevSection)}
            >
              ← Önceki bölüm
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!nextSection}
              onClick={() => nextSection && goToSection(nextSection)}
            >
              Sonraki bölüm →
            </button>
          </div>

          <div className="site-settings-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Kaydediliyor…' : isNew ? 'Oluştur' : 'Kaydet'}
            </button>
            <Link to="/site-settings" className="btn btn-ghost">İptal</Link>
          </div>
        </form>
      </div>

      <div className="site-settings-save-bar">
        <span className="site-settings-save-bar-label">
          {form.name || 'Yeni UI'}
          {!isNew && form.code && <code>{form.code}</code>}
        </span>
        <div className="site-settings-save-bar-actions">
          <Link to="/site-settings" className="btn btn-ghost btn-sm">İptal</Link>
          <button
            type="submit"
            form="site-settings-form"
            className="btn btn-primary btn-sm"
            disabled={saving}
          >
            {saving ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </div>
      </div>
    </>
  );
}
