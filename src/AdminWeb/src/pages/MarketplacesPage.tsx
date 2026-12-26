import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import { IconMarketplace, IconPlus } from '../components/Icons';
import PageHeader from '../components/PageHeader';

type Provider = 'Trendyol' | 'Hepsiburada';

type MarketplaceAccount = {
  id: string;
  provider: Provider;
  name: string;
  sellerId: string;
  apiKey: string;
  hasApiSecret: boolean;
  isSandbox: boolean;
  isActive: boolean;
  autoSyncProducts: boolean;
  autoSyncStockOnOrder: boolean;
  defaultBrandId?: string | null;
  defaultCategoryId?: string | null;
  defaultCargoCompanyId?: number | null;
  defaultVatRate: number;
  priceMarkupPercent: number;
  imageBaseUrl?: string | null;
  lastSyncAt?: string | null;
  lastSyncStatus?: string | null;
  lastSyncMessage?: string | null;
};

type SyncLog = {
  id: string;
  marketplaceAccountId: string;
  provider: string;
  action: string;
  success: boolean;
  itemsProcessed: number;
  batchRequestId?: string | null;
  message?: string | null;
  responseSnippet?: string | null;
  createdAt: string;
};

type OperationResponse = {
  success: boolean;
  message: string;
  data?: {
    success: boolean;
    itemsProcessed: number;
    batchRequestId?: string | null;
    message: string;
    responseSnippet?: string | null;
  };
};

const emptyForm = {
  provider: 'Trendyol' as Provider,
  name: '',
  sellerId: '',
  apiKey: '',
  apiSecret: '',
  isSandbox: true,
  isActive: true,
  autoSyncProducts: true,
  autoSyncStockOnOrder: true,
  defaultBrandId: '',
  defaultCategoryId: '',
  defaultCargoCompanyId: '10',
  defaultVatRate: '20',
  priceMarkupPercent: '0',
  imageBaseUrl: 'https://e-commerce.digitalep.net',
};

const formatDate = (iso?: string | null) => {
  if (!iso) return 'Henüz yok';
  try {
    return new Date(iso).toLocaleString('tr-TR');
  } catch {
    return iso;
  }
};

const actionLabel = (action: string) => {
  switch (action) {
    case 'TestConnection':
      return 'Bağlantı Testi';
    case 'SyncProducts':
      return 'Ürün Gönderimi';
    case 'SyncInventory':
      return 'Stok & Fiyat Güncelleme';
    case 'AutoSyncProduct':
      return 'Otomatik Ürün Senkronizasyonu';
    case 'AutoSyncStock':
      return 'Otomatik Stok Senkronizasyonu';
    default:
      return action;
  }
};

export default function MarketplacesPage() {
  const [accounts, setAccounts] = useState<MarketplaceAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logsAccount, setLogsAccount] = useState<MarketplaceAccount | null>(null);
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api<{ success: boolean; data: MarketplaceAccount[] }>('/api/admin/marketplaces');
      setAccounts(res.data ?? []);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Hesaplar yüklenemedi' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
  };

  const openCreate = (provider: Provider = 'Trendyol') => {
    setForm({
      ...emptyForm,
      provider,
      name: provider === 'Trendyol' ? 'Trendyol Mağazam' : 'Hepsiburada Mağazam',
      defaultCargoCompanyId: provider === 'Trendyol' ? '10' : '',
    });
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  const openEdit = (acc: MarketplaceAccount) => {
    setForm({
      provider: acc.provider,
      name: acc.name,
      sellerId: acc.sellerId,
      apiKey: acc.apiKey,
      apiSecret: '',
      isSandbox: acc.isSandbox,
      isActive: acc.isActive,
      autoSyncProducts: acc.autoSyncProducts,
      autoSyncStockOnOrder: acc.autoSyncStockOnOrder,
      defaultBrandId: acc.defaultBrandId ?? '',
      defaultCategoryId: acc.defaultCategoryId ?? '',
      defaultCargoCompanyId: acc.defaultCargoCompanyId ? String(acc.defaultCargoCompanyId) : '',
      defaultVatRate: String(acc.defaultVatRate ?? 20),
      priceMarkupPercent: String(acc.priceMarkupPercent ?? 0),
      imageBaseUrl: acc.imageBaseUrl ?? 'https://e-commerce.digitalep.net',
    });
    setEditingId(acc.id);
    setError('');
    setShowForm(true);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        provider: form.provider,
        name: form.name.trim(),
        sellerId: form.sellerId.trim(),
        apiKey: form.apiKey.trim(),
        apiSecret: form.apiSecret.trim() || null,
        isSandbox: form.isSandbox,
        isActive: form.isActive,
        autoSyncProducts: form.autoSyncProducts,
        autoSyncStockOnOrder: form.autoSyncStockOnOrder,
        defaultBrandId: form.defaultBrandId.trim() || null,
        defaultCategoryId: form.defaultCategoryId.trim() || null,
        defaultCargoCompanyId: form.defaultCargoCompanyId.trim() ? Number(form.defaultCargoCompanyId) : null,
        defaultVatRate: Number(form.defaultVatRate || 20),
        priceMarkupPercent: Number(form.priceMarkupPercent || 0),
        imageBaseUrl: form.imageBaseUrl.trim() || null,
      };

      if (editingId) {
        await api(`/api/admin/marketplaces/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: 'Pazaryeri hesabı güncellendi.' });
      } else {
        await api('/api/admin/marketplaces', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: 'Pazaryeri hesabı eklendi.' });
      }

      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (acc: MarketplaceAccount) => {
    if (!window.confirm(`"${acc.name}" (${acc.provider}) hesabını silmek istiyor musunuz?`)) return;
    try {
      await api(`/api/admin/marketplaces/${acc.id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', text: 'Hesap silindi.' });
      if (logsAccount?.id === acc.id) setLogsAccount(null);
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Silinemedi' });
    }
  };

  const runAction = async (
    acc: MarketplaceAccount,
    action: 'test' | 'sync-products' | 'sync-inventory'
  ) => {
    const key = `${acc.id}:${action}`;
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await api<OperationResponse>(`/api/admin/marketplaces/${acc.id}/${action}`, {
        method: 'POST',
        body: action === 'test' ? undefined : JSON.stringify({}),
      });
      setFeedback({
        type: res.success ? 'success' : 'error',
        text: `${acc.name}: ${res.message}`,
      });
      await load();
      if (logsAccount?.id === acc.id) {
        await openLogs(acc);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'İşlem başarısız' });
    } finally {
      setBusyKey(null);
    }
  };

  const openLogs = async (acc: MarketplaceAccount) => {
    setLogsAccount(acc);
    setLogsLoading(true);
    try {
      const res = await api<{ success: boolean; data: SyncLog[] }>(`/api/admin/marketplaces/${acc.id}/logs`);
      setLogs(res.data ?? []);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Loglar yüklenemedi' });
    } finally {
      setLogsLoading(false);
    }
  };

  const isTrendyol = form.provider === 'Trendyol';

  return (
    <>
      <PageHeader
        title="Pazaryeri Entegrasyonları"
        subtitle="Trendyol ve Hepsiburada mağazalarınızı bağlayın; ürün, fiyat ve stoklarınız otomatik aktarılsın"
      />

      {feedback && (
        <div
          className={feedback.type === 'error' ? 'error-banner' : 'card'}
          style={
            feedback.type === 'success'
              ? {
                  marginBottom: '1rem',
                  borderColor: '#16a34a',
                  background: 'rgba(22, 163, 74, 0.08)',
                  color: '#15803d',
                  fontWeight: 500,
                }
              : { marginBottom: '1rem' }
          }
        >
          {feedback.text}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <h3 className="card-title" style={{ margin: 0 }}>
          Bağlı Mağazalar
        </h3>
        {showForm ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              resetForm();
              setShowForm(false);
            }}
          >
            ← Listeye dön
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => openCreate('Trendyol')}>
              <IconPlus size={16} /> Trendyol Ekle
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => openCreate('Hepsiburada')}>
              <IconPlus size={16} /> Hepsiburada Ekle
            </button>
          </div>
        )}
      </div>

      {showForm ? (
        <div className="card" style={{ maxWidth: 680 }}>
          <h3 className="card-title">
            {editingId ? 'Pazaryeri Hesabını Düzenle' : `Yeni ${form.provider} Mağazası Ekle`}
          </h3>
          <form className="form-grid" onSubmit={onSubmit}>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="mp-provider">Pazaryeri *</label>
                <select
                  id="mp-provider"
                  value={form.provider}
                  disabled={!!editingId}
                  onChange={(e) => {
                    const p = e.target.value as Provider;
                    setForm({
                      ...form,
                      provider: p,
                      defaultCargoCompanyId: p === 'Trendyol' ? form.defaultCargoCompanyId || '10' : '',
                    });
                  }}
                >
                  <option value="Trendyol">Trendyol</option>
                  <option value="Hepsiburada">Hepsiburada</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="mp-name">Mağaza / Hesap Adı *</label>
                <input
                  id="mp-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={isTrendyol ? 'Trendyol - Tedarik Dükkanı' : 'Hepsiburada - Tedarik Dükkanı'}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="mp-seller">
                {isTrendyol ? 'Trendyol Satıcı ID (SupplierId) *' : 'Hepsiburada Merchant ID *'}
              </label>
              <input
                id="mp-seller"
                value={form.sellerId}
                onChange={(e) => setForm({ ...form, sellerId: e.target.value })}
                placeholder={isTrendyol ? 'Örn: 123456' : 'Örn: 00000000-0000-0000-0000-000000000000'}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="mp-key">{isTrendyol ? 'API Key *' : 'API Kullanıcı Adı / Service Key *'}</label>
                <input
                  id="mp-key"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="mp-secret">
                  {isTrendyol ? 'API Secret' : 'API Şifre / Secret Key'} {editingId ? '(değiştirmek için doldurun)' : '*'}
                </label>
                <input
                  id="mp-secret"
                  type="password"
                  value={form.apiSecret}
                  onChange={(e) => setForm({ ...form, apiSecret: e.target.value })}
                  required={!editingId}
                  placeholder={editingId ? 'Mevcut anahtar korunur' : ''}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="mp-brand">
                  {isTrendyol ? 'Varsayılan Marka ID (brandId)' : 'Varsayılan Marka Adı'}
                </label>
                <input
                  id="mp-brand"
                  value={form.defaultBrandId}
                  onChange={(e) => setForm({ ...form, defaultBrandId: e.target.value })}
                  placeholder={isTrendyol ? 'Örn: 1791 (sayısal ID)' : 'Örn: Altıneller'}
                />
              </div>
              <div className="field">
                <label htmlFor="mp-cat">Varsayılan Kategori ID (categoryId)</label>
                <input
                  id="mp-cat"
                  value={form.defaultCategoryId}
                  onChange={(e) => setForm({ ...form, defaultCategoryId: e.target.value })}
                  placeholder={isTrendyol ? 'Trendyol yaprak kategori ID' : 'Hepsiburada kategori ID'}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="mp-markup">Pazaryeri Fiyat Farkı (%)</label>
                <input
                  id="mp-markup"
                  type="number"
                  step="0.5"
                  value={form.priceMarkupPercent}
                  onChange={(e) => setForm({ ...form, priceMarkupPercent: e.target.value })}
                />
                <div className="product-meta">Örn: 15 yazarsanız site fiyatının +%15 üstüne gönderilir</div>
              </div>
              <div className="field">
                <label htmlFor="mp-vat">Varsayılan KDV Oranı (%)</label>
                <select
                  id="mp-vat"
                  value={form.defaultVatRate}
                  onChange={(e) => setForm({ ...form, defaultVatRate: e.target.value })}
                >
                  <option value="20">%20</option>
                  <option value="10">%10</option>
                  <option value="1">%1</option>
                  <option value="0">%0</option>
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              {isTrendyol && (
                <div className="field">
                  <label htmlFor="mp-cargo">Varsayılan Kargo Firma ID</label>
                  <input
                    id="mp-cargo"
                    type="number"
                    value={form.defaultCargoCompanyId}
                    onChange={(e) => setForm({ ...form, defaultCargoCompanyId: e.target.value })}
                    placeholder="10 (MNG), 17 (Trendyol Express)"
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="mp-img-base">Görsel Ana URL</label>
                <input
                  id="mp-img-base"
                  value={form.imageBaseUrl}
                  onChange={(e) => setForm({ ...form, imageBaseUrl: e.target.value })}
                  placeholder="https://e-commerce.digitalep.net"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.5rem', paddingTop: '0.25rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isSandbox}
                  onChange={(e) => setForm({ ...form, isSandbox: e.target.checked })}
                />
                <span>Test / Sandbox modu (canlıya geçerken işareti kaldırın)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                <span>Hesap aktif</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.autoSyncProducts}
                  onChange={(e) => setForm({ ...form, autoSyncProducts: e.target.checked })}
                />
                <span>Ürün eklenince / güncellenince otomatik pazaryerine gönder</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.autoSyncStockOnOrder}
                  onChange={(e) => setForm({ ...form, autoSyncStockOnOrder: e.target.checked })}
                />
                <span>Siteden sipariş gelince / iptal olunca stoğu otomatik güncelle</span>
              </label>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Kaydediliyor...' : editingId ? 'Güncelle' : 'Kaydet'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                İptal
              </button>
            </div>
          </form>
        </div>
      ) : loading ? (
        <div className="card">Yükleniyor...</div>
      ) : accounts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem', opacity: 0.6 }}>
            <IconMarketplace size={36} />
          </div>
          <h3 className="card-title">Henüz bağlı pazaryeri hesabı yok</h3>
          <p className="product-meta" style={{ maxWidth: 460, margin: '0 auto 1.25rem' }}>
            Trendyol veya Hepsiburada satıcı API bilgilerinizi ekleyin; sitenizdeki ürünler, fiyatlar ve stoklar otomatik
            olarak pazaryerlerine aktarılsın.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => openCreate('Trendyol')}>
              Trendyol Hesabı Bağla
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => openCreate('Hepsiburada')}>
              Hepsiburada Hesabı Bağla
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {accounts.map((acc) => (
            <div key={acc.id} className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.05rem' }}>{acc.name}</strong>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 600,
                        background: acc.provider === 'Trendyol' ? '#fff7ed' : '#fef2f2',
                        color: acc.provider === 'Trendyol' ? '#ea580c' : '#dc2626',
                        border: '1px solid currentColor',
                      }}
                    >
                      {acc.provider}
                    </span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 600,
                        background: acc.isSandbox ? '#eff6ff' : '#ecfdf5',
                        color: acc.isSandbox ? '#2563eb' : '#059669',
                      }}
                    >
                      {acc.isSandbox ? 'Sandbox' : 'Canlı'}
                    </span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: 12,
                        background: acc.isActive ? '#ecfdf5' : '#f3f4f6',
                        color: acc.isActive ? '#047857' : '#6b7280',
                      }}
                    >
                      {acc.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                  </div>
                  <div className="product-meta" style={{ marginTop: '0.4rem' }}>
                    Satıcı ID: <strong>{acc.sellerId}</strong> · Komisyon farkı:{' '}
                    <strong>%{acc.priceMarkupPercent}</strong> · Oto ürün:{' '}
                    <strong>{acc.autoSyncProducts ? 'Açık' : 'Kapalı'}</strong> · Oto stok:{' '}
                    <strong>{acc.autoSyncStockOnOrder ? 'Açık' : 'Kapalı'}</strong>
                  </div>
                  <div className="product-meta" style={{ marginTop: '0.25rem' }}>
                    Son işlem: <strong>{formatDate(acc.lastSyncAt)}</strong>
                    {acc.lastSyncMessage ? ` — ${acc.lastSyncMessage}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={busyKey !== null}
                    onClick={() => runAction(acc, 'test')}
                  >
                    {busyKey === `${acc.id}:test` ? 'Test ediliyor...' : 'Bağlantıyı Test Et'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busyKey !== null}
                    onClick={() => runAction(acc, 'sync-products')}
                  >
                    {busyKey === `${acc.id}:sync-products` ? 'Gönderiliyor...' : 'Ürünleri Gönder'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={busyKey !== null}
                    onClick={() => runAction(acc, 'sync-inventory')}
                  >
                    {busyKey === `${acc.id}:sync-inventory` ? 'Güncelleniyor...' : 'Stok & Fiyat Güncelle'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => openLogs(acc)}>
                    Loglar
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => openEdit(acc)}>
                    Düzenle
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => onDelete(acc)}>
                    Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {logsAccount && (
        <div className="card" style={{ marginTop: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 className="card-title" style={{ margin: 0 }}>
              Senkronizasyon Logları — {logsAccount.name} ({logsAccount.provider})
            </h3>
            <button type="button" className="btn btn-secondary" onClick={() => setLogsAccount(null)}>
              Kapat
            </button>
          </div>
          {logsLoading ? (
            <p className="product-meta">Loglar yükleniyor...</p>
          ) : logs.length === 0 ? (
            <p className="product-meta">Bu hesap için henüz işlem kaydı yok.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {logs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 10,
                    border: '1px solid var(--border, #e5e7eb)',
                    background: log.success ? 'rgba(22, 163, 74, 0.04)' : 'rgba(220, 38, 38, 0.05)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>
                      {log.success ? '✓' : '✕'} {actionLabel(log.action)} ({log.itemsProcessed} ürün)
                    </strong>
                    <span className="product-meta">{formatDate(log.createdAt)}</span>
                  </div>
                  {log.message && <div style={{ fontSize: 13, marginTop: 4 }}>{log.message}</div>}
                  {log.batchRequestId && (
                    <div className="product-meta" style={{ marginTop: 2 }}>
                      Batch / Takip ID: <code>{log.batchRequestId}</code>
                    </div>
                  )}
                  {log.responseSnippet && (
                    <details style={{ marginTop: 6 }}>
                      <summary className="product-meta" style={{ cursor: 'pointer' }}>
                        API yanıt detayı
                      </summary>
                      <pre
                        style={{
                          marginTop: 6,
                          padding: 8,
                          borderRadius: 8,
                          background: 'rgba(0,0,0,0.04)',
                          fontSize: 11,
                          overflowX: 'auto',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                      >
                        {log.responseSnippet}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
