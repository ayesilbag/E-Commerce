import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, uploadImage } from '../api/client';
import GalleryGrid from '../components/GalleryGrid';
import GalleryUploadField from '../components/GalleryUploadField';
import ImageUploadField from '../components/ImageUploadField';
import PageHeader from '../components/PageHeader';

type Category = { id: string; name: string };

export default function ProductFormPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(0);
  const [originalPrice, setOriginalPrice] = useState<number | ''>('');
  const [stock, setStock] = useState(0);
  const [image, setImage] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ success: boolean; data: Category[] }>('/api/admin/categories')
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!isNew && id) {
      api<{ success: boolean; data: Record<string, unknown> }>(`/api/admin/products/${id}`).then((res) => {
        const p = res.data;
        setName(String(p.name ?? ''));
        setSku(String(p.sku ?? ''));
        setCategory(String(p.category ?? ''));
        setDescription(String(p.description ?? ''));
        setPrice(Number(p.price ?? 0));
        setOriginalPrice(p.originalPrice != null ? Number(p.originalPrice) : '');
        setStock(Number(p.stock ?? 0));
        setImage(String(p.image ?? ''));
        setImages(Array.isArray(p.images) ? (p.images as string[]) : []);
        setIsActive(Boolean(p.isActive));
        setIsFeatured(Boolean(p.isFeatured));
      });
    }
  }, [id, isNew]);

  const uploadProductImage = async (file: File) => {
    setError('');
    const result = await uploadImage(file, 'products', isNew ? undefined : id);
    setImage(result.url);
  };

  const uploadGalleryImages = async (files: File[]) => {
    setError('');
    const urls: string[] = [];
    for (const file of files) {
      const result = await uploadImage(file, 'products', isNew ? undefined : id);
      urls.push(result.url);
    }
    setImages((prev) => [...prev, ...urls]);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const body = {
      name,
      sku,
      category,
      description,
      price,
      originalPrice: originalPrice === '' ? null : originalPrice,
      stock,
      image,
      images,
      isActive,
      isFeatured,
    };

    try {
      if (isNew) {
        await api('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(body),
        });
      } else {
        await api(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      }
      navigate('/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadError = (err: unknown) => {
    setError(err instanceof Error ? err.message : 'Yükleme hatası');
    throw err;
  };

  return (
    <>
      <PageHeader
        title={isNew ? 'Yeni ürün' : 'Ürün düzenle'}
        subtitle={isNew ? 'Mağazanıza yeni bir ürün ekleyin' : 'Ürün bilgilerini güncelleyin'}
      />

      <form onSubmit={onSubmit} className="form-layout">
        <div className="card">
          <h3 className="card-title">Temel bilgiler</h3>
          <div className="form-grid">
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="name">Ürün adı *</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="sku">SKU *</label>
                <input id="sku" value={sku} onChange={(e) => setSku(e.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="category">Kategori *</label>
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} required>
                <option value="">Kategori seçin</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="description">Açıklama</label>
              <textarea id="description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="price">Fiyat (₺)</label>
                <input id="price" type="number" step="0.01" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="originalPrice">Eski fiyat (₺)</label>
                <input
                  id="originalPrice"
                  type="number"
                  step="0.01"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="stock">Stok adedi</label>
              <input id="stock" type="number" value={stock} onChange={(e) => setStock(Number(e.target.value))} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card">
            <h3 className="card-title">Görseller</h3>
            <ImageUploadField
              label="Kapak görseli"
              value={image}
              onChange={setImage}
              onUpload={(file) => uploadProductImage(file).catch(handleUploadError)}
              onUploadStateChange={setUploadBusy}
              previewMaxHeight={120}
              showUrlInput={false}
              hint="Mağaza listesinde ve ürün kartında gösterilir"
            />
            <GalleryUploadField
              onFiles={(files) => uploadGalleryImages(files).catch(handleUploadError)}
              onUploadStateChange={setUploadBusy}
              disabled={uploadBusy}
            />
            {images.length > 0 && <GalleryGrid images={images} onChange={setImages} disabled={uploadBusy} />}
          </div>

          <div className="card">
            <h3 className="card-title">Yayın</h3>
            <label className="checkbox-field">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Vitrinde aktif
            </label>
            <label className="checkbox-field" style={{ marginTop: '0.75rem' }}>
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              Öne çıkan ürün
            </label>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <div className="actions">
            <button type="submit" className="btn btn-primary" disabled={saving || uploadBusy}>
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/products')}>
              İptal
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
