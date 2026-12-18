import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { IconPlus, IconSettings } from '../components/Icons';
import PageHeader from '../components/PageHeader';

type SiteSettingsListItem = {
  id: string;
  code: string;
  name: string;
  siteName: string;
  domain?: string;
  logoUrl?: string;
  themePrimaryLight?: string;
  isActive: boolean;
  isDefault: boolean;
  paymentComplianceCompleted?: number;
  paymentComplianceTotal?: number;
};

function compliancePercent(item: SiteSettingsListItem): number {
  const total = item.paymentComplianceTotal ?? 0;
  if (total === 0) return 0;
  return Math.round(((item.paymentComplianceCompleted ?? 0) / total) * 100);
}

function complianceComplete(item: SiteSettingsListItem): boolean {
  const total = item.paymentComplianceTotal ?? 0;
  return total > 0 && item.paymentComplianceCompleted === total;
}

export default function SiteSettingsPage() {
  const [items, setItems] = useState<SiteSettingsListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api<{ success: boolean; data: SiteSettingsListItem[] }>('/api/admin/site-settings');
      setItems(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Liste alınamadı');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const active = items.filter((i) => i.isActive).length;
    const compliant = items.filter(complianceComplete).length;
    return { total: items.length, active, compliant };
  }, [items]);

  const remove = async (id: string, name: string) => {
    if (!confirm(`"${name}" UI ayarları silinsin mi?`)) return;
    try {
      await api(`/api/admin/site-settings/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silme başarısız');
    }
  };

  return (
    <>
      <PageHeader
        title="Site Ayarları"
        subtitle="Her storefront UI için marka, içerik ve yasal sayfa yapılandırması"
        action={
          <Link to="/site-settings/new" className="btn btn-primary">
            <IconPlus size={18} />
            Yeni UI
          </Link>
        }
      />

      {error && <div className="error-banner">{error}</div>}

      {!loading && items.length > 0 && (
        <div className="ui-settings-stats">
          <div className="ui-settings-stat-card">
            <span className="ui-settings-stat-value">{stats.total}</span>
            <span className="ui-settings-stat-label">Toplam UI</span>
          </div>
          <div className="ui-settings-stat-card">
            <span className="ui-settings-stat-value">{stats.active}</span>
            <span className="ui-settings-stat-label">Aktif</span>
          </div>
          <div className="ui-settings-stat-card">
            <span className="ui-settings-stat-value">{stats.compliant}</span>
            <span className="ui-settings-stat-label">Ödeme uyumlu</span>
          </div>
        </div>
      )}

      <div className="card card-flush">
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Yükleniyor…
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <IconSettings size={28} />
            </div>
            <h3>Henüz UI tanımı yok</h3>
            <p>Mağaza vitrini için ilk UI profilinizi oluşturun.</p>
            <Link to="/site-settings/new" className="btn btn-primary">
              İlk UI&apos;yı oluştur
            </Link>
          </div>
        ) : (
          <>
            <div className="ui-settings-toolbar">
              <p className="ui-settings-toolbar-hint">
                Her UI, <code>VITE_UI_CODE</code> ile eşleşen kendi ayar setini kullanır.
              </p>
            </div>
            <div className="table-wrap">
              <table className="table ui-settings-table">
                <thead>
                  <tr>
                    <th>Mağaza</th>
                    <th className="col-hide-mobile">Domain</th>
                    <th>Ödeme uyumu</th>
                    <th>Durum</th>
                    <th className="table-actions-col" aria-label="İşlemler" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const percent = compliancePercent(item);
                    const complete = complianceComplete(item);
                    const accent = item.themePrimaryLight || '#5b4cdb';

                    return (
                      <tr key={item.id} className="ui-settings-row">
                        <td>
                          <Link to={`/site-settings/${item.id}`} className="ui-brand-cell">
                            <span
                              className="ui-brand-avatar"
                              style={{ '--brand-accent': accent } as CSSProperties}
                            >
                              {item.logoUrl ? (
                                <img src={item.logoUrl} alt="" />
                              ) : (
                                (item.siteName || item.name).charAt(0).toUpperCase()
                              )}
                            </span>
                            <span className="ui-brand-text">
                              <span className="product-name">{item.name}</span>
                              <span className="product-meta">
                                <code>{item.code}</code>
                                <span className="ui-brand-divider">·</span>
                                {item.siteName}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="col-hide-mobile">
                          {item.domain ? (
                            <a
                              href={item.domain.startsWith('http') ? item.domain : `https://${item.domain}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ui-domain-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {item.domain.replace(/^https?:\/\//, '')}
                            </a>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          {item.paymentComplianceTotal != null && item.paymentComplianceTotal > 0 ? (
                            <div className="ui-compliance-inline">
                              <div className="ui-compliance-inline-bar">
                                <div
                                  className={`ui-compliance-inline-fill${complete ? ' complete' : ''}`}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                              <span className={`ui-compliance-inline-label${complete ? ' complete' : ''}`}>
                                {item.paymentComplianceCompleted}/{item.paymentComplianceTotal}
                              </span>
                            </div>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          <div className="ui-status-badges">
                            {item.isDefault && <span className="badge badge-accent">Varsayılan</span>}
                            {item.isActive ? (
                              <span className="badge badge-success">Aktif</span>
                            ) : (
                              <span className="badge badge-muted">Pasif</span>
                            )}
                          </div>
                        </td>
                        <td className="table-actions-col">
                          <div className="actions ui-settings-actions">
                            <Link to={`/site-settings/${item.id}`} className="btn btn-secondary btn-sm">
                              Düzenle
                            </Link>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => remove(item.id, item.name)}
                            >
                              Sil
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
