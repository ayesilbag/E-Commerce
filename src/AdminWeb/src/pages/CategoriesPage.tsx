import { FormEvent, useEffect, useState } from 'react';
import { api, uploadImage } from '../api/client';
import { IconCategories, IconPlus } from '../components/Icons';
import ImageUploadField from '../components/ImageUploadField';
import PageHeader from '../components/PageHeader';

type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive: boolean;
  displayOrder: number;
};

export default function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [image, setImage] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api<{ success: boolean; data: Category[] }>('/api/admin/categories');
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setName('');
    setSlug('');
    setImage('');
    setDisplayOrder(0);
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
        name,
        slug: slug || undefined,
        image: image || null,
        displayOrder,
        isActive,
      };

      if (editingId) {
        await api(`/api/admin/categories/${editingId}`, { method: 'PUT', body: JSON.stringify(body) });
      } else {
        await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) });
      }

      resetForm();
      await load();
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata');
    }
  };

  const startEdit = (category: Category) => {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setImage(category.image ?? '');
    setDisplayOrder(category.displayOrder);
    setIsActive(category.isActive);
    setShowForm(true);
  };

  const remove = async (id: string) => {
    if (!confirm('Kategori silinsin mi?')) return;
    await api(`/api/admin/categories/${id}`, { method: 'DELETE' });
    if (editingId === id) resetForm();
    await load();
  };

  return (
    <>
      <PageHeader
        title="Kategoriler"
        subtitle="Ürün kategorilerinizi düzenleyin"
        action={
          showForm ? (
            <button type="button" className="btn btn-secondary" onClick={backToList}>
              ← Listeye dön
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
              <IconPlus size={18} />
              Yeni kategori
            </button>
          )
        }
      />

      {showForm ? (
        <div className="card" style={{ maxWidth: 480 }}>
          <h3 className="card-title">{editingId ? 'Kategoriyi düzenle' : 'Yeni kategori'}</h3>
          <form className="form-grid" onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="cat-name">Ad *</label>
              <input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="cat-slug">Slug</label>
              <input id="cat-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="otomatik oluşturulur" />
            </div>
            <div className="field">
              <label htmlFor="cat-order">Sıra</label>
              <input id="cat-order" type="number" value={displayOrder} onChange={(e) => setDisplayOrder(Number(e.target.value))} />
            </div>
            <label className="checkbox-field">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Aktif
            </label>
            <ImageUploadField
              label="Görsel"
              value={image}
              onChange={setImage}
              onUpload={async (file) => {
                setUploading(true);
                setError('');
                try {
                  const result = await uploadImage(file, 'categories');
                  setImage(result.url);
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Görsel yüklenemedi');
                } finally {
                  setUploading(false);
                }
              }}
              previewMaxHeight={80}
              showUrlInput={false}
            />
            {error && <div className="error-banner">{error}</div>}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary" disabled={uploading}>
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
                <IconCategories size={28} />
              </div>
              <h3>Kategori yok</h3>
              <p>İlk kategorinizi ekleyin.</p>
              <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
                Kategori ekle
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Görsel</th>
                    <th>Ad</th>
                    <th>Slug</th>
                    <th>Sıra</th>
                    <th>Durum</th>
                    <th className="table-actions-col" aria-label="İşlemler" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td>{c.image ? <img src={c.image} alt="" className="thumb" /> : <div className="thumb" />}</td>
                      <td className="product-name">{c.name}</td>
                      <td className="muted">{c.slug}</td>
                      <td>{c.displayOrder}</td>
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
