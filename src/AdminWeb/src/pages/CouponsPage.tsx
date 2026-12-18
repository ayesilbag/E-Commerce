import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import { IconCoupon, IconPlus } from '../components/Icons';
import PageHeader from '../components/PageHeader';

type Coupon = {
  id: string;
  code: string;
  description?: string;
  discountAmount?: number;
  discountPercent?: number;
  minimumOrderAmount?: number;
  maxUses?: number;
  usedCount: number;
  isActive: boolean;
};

export default function CouponsPage() {
  const [items, setItems] = useState<Coupon[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountAmount, setDiscountAmount] = useState<number | ''>('');
  const [discountPercent, setDiscountPercent] = useState<number | ''>('');
  const [minimumOrderAmount, setMinimumOrderAmount] = useState<number | ''>('');
  const [maxUses, setMaxUses] = useState<number | ''>('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api<{ success: boolean; data: Coupon[] }>('/api/admin/coupons');
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setCode('');
    setDescription('');
    setDiscountAmount('');
    setDiscountPercent('');
    setMinimumOrderAmount('');
    setMaxUses('');
    setIsActive(true);
    setEditingId(null);
    setError('');
  };

  const backToList = () => {
    resetForm();
    setShowForm(false);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const body = {
        code,
        description: description || null,
        discountAmount: discountAmount === '' ? null : discountAmount,
        discountPercent: discountPercent === '' ? null : discountPercent,
        minimumOrderAmount: minimumOrderAmount === '' ? null : minimumOrderAmount,
        maxUses: maxUses === '' ? null : maxUses,
        isActive,
      };

      if (editingId) {
        await api(`/api/admin/coupons/${editingId}`, { method: 'PUT', body: JSON.stringify(body) });
      } else {
        await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(body) });
      }

      resetForm();
      await load();
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata');
    }
  };

  const startEdit = (coupon: Coupon) => {
    setEditingId(coupon.id);
    setCode(coupon.code);
    setDescription(coupon.description ?? '');
    setDiscountAmount(coupon.discountAmount ?? '');
    setDiscountPercent(coupon.discountPercent ?? '');
    setMinimumOrderAmount(coupon.minimumOrderAmount ?? '');
    setMaxUses(coupon.maxUses ?? '');
    setIsActive(coupon.isActive);
    setShowForm(true);
  };

  const remove = async (id: string) => {
    if (!confirm('Kupon silinsin mi?')) return;
    await api(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    if (editingId === id) resetForm();
    await load();
  };

  return (
    <>
      <PageHeader
        title="Kuponlar"
        subtitle="İndirim kodlarını yönetin"
        action={
          showForm ? (
            <button type="button" className="btn btn-secondary" onClick={backToList}>
              ← Listeye dön
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
              <IconPlus size={18} />
              Yeni kupon
            </button>
          )
        }
      />

      {showForm ? (
        <div className="card" style={{ maxWidth: 480 }}>
          <h3 className="card-title">{editingId ? 'Kuponu düzenle' : 'Yeni kupon'}</h3>
          <form className="form-grid" onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="code">Kod *</label>
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required placeholder="YAZ2026" />
            </div>
            <div className="field">
              <label htmlFor="desc">Açıklama</label>
              <input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="amt">Tutar (₺)</label>
                <input id="amt" type="number" step="0.01" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value === '' ? '' : Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="pct">Yüzde (%)</label>
                <input id="pct" type="number" step="0.01" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value === '' ? '' : Number(e.target.value))} />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="min">Min. sipariş (₺)</label>
                <input id="min" type="number" value={minimumOrderAmount} onChange={(e) => setMinimumOrderAmount(e.target.value === '' ? '' : Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="max">Max kullanım</label>
                <input id="max" type="number" value={maxUses} onChange={(e) => setMaxUses(e.target.value === '' ? '' : Number(e.target.value))} />
              </div>
            </div>
            <label className="checkbox-field">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Aktif
            </label>
            {error && <div className="error-banner">{error}</div>}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Güncelle' : (
                  <>
                    <IconPlus size={18} />
                    Ekle
                  </>
                )}
              </button>
              <button type="button" className="btn btn-secondary" onClick={backToList}>
                İptal
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="card card-flush">
          {loading ? (
            <div className="loading-state">
              <span className="spinner" />
              Yükleniyor...
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <IconCoupon size={28} />
              </div>
              <h3>Kupon yok</h3>
              <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
                Kupon ekle
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kod</th>
                    <th>İndirim</th>
                    <th>Kullanım</th>
                    <th>Durum</th>
                    <th className="table-actions-col" aria-label="İşlemler" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td className="product-name">{c.code}</td>
                      <td>
                        {c.discountAmount != null ? `${c.discountAmount} ₺` : ''}
                        {c.discountPercent != null ? `%${c.discountPercent}` : ''}
                      </td>
                      <td>
                        {c.usedCount}
                        {c.maxUses != null ? ` / ${c.maxUses}` : ''}
                      </td>
                      <td>
                        <span className={`badge ${c.isActive ? 'badge-success' : 'badge-muted'}`}>
                          {c.isActive ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                      <td className="table-actions-col">
                        <div className="actions">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(c)}>
                            Düzenle
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(c.id)}>
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
