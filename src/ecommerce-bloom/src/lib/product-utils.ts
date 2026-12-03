import type { Product } from '@/types';

export const getApiBaseUrl = () =>
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '' : 'https://e-commerce.digitalep.net');

export const getApiOrigin = () =>
  import.meta.env.VITE_API_ORIGIN ||
  getApiBaseUrl().replace(/\/api\/?$/, '') ||
  (import.meta.env.DEV ? '' : 'https://e-commerce.digitalep.net');

export const getImageUrl = (path: string | undefined): string => {
  if (!path) return '/placeholder.svg';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('/')) {
    const origin = getApiOrigin();
    // Dev: relative path → Vite proxy (/uploads → localhost:5001)
    if (origin) return `${origin}${path}`;
    return path;
  }
  return path;
};

export const normalizeProduct = (product: Record<string, unknown>): Product => {
  let images: string[] = [];
  if (Array.isArray(product.images)) {
    images = product.images as string[];
  } else if (typeof product.images === 'string') {
    images = [product.images];
  } else if (product.image) {
    images = [product.image as string];
  }

  if (images.length === 0) {
    images = ['/placeholder.svg'];
  }

  const normalizedImages = images.map((img) => getImageUrl(img));

  return {
    id: String(product.id),
    name: String(product.name ?? ''),
    description: String(product.description ?? ''),
    longDescription: product.longDescription as string | undefined,
    price: Number(product.price ?? 0),
    originalPrice: product.originalPrice != null ? Number(product.originalPrice) : undefined,
    category: String(product.category ?? ''),
    subcategory: product.subcategory as string | undefined,
    image: normalizedImages[0],
    images: normalizedImages,
    stock: Number(product.stock ?? 0),
    sku: product.sku as string | undefined,
    barcode: product.barcode as string | undefined,
    specifications: Array.isArray(product.specifications) ? product.specifications : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    rating: Number(product.rating ?? 0),
    reviewCount: Number(product.reviewCount ?? 0),
    badge: product.badge as string | undefined,
    isActive: product.isActive !== false,
    isFeatured: Boolean(product.isFeatured),
    tags: Array.isArray(product.tags) ? product.tags : [],
    createdAt: String(product.createdAt ?? ''),
    updatedAt: String(product.updatedAt ?? ''),
    deletedAt: product.deletedAt as string | undefined,
  };
};

export const getCategoryImageUrl = (image: string | undefined): string => {
  if (!image) return '/placeholder.svg';
  return getImageUrl(image);
};

const PRODUCT_UPPER_UNITS = new Set(['ML', 'LT', 'GR', 'KG', 'CM', 'MM', 'GB', 'TB', 'MB', 'LED', 'USB', 'HD', '4K', 'TV', 'PC', 'SPF']);

/** Pazar yerinden gelen tekrarlı / TAM BÜYÜK ürün başlıklarını okunaklı hale getirir */
export const cleanProductTitle = (raw: string | undefined): string => {
  if (!raw) return '';
  let text = raw.replace(/\s+/g, ' ').trim();
  // Ardışık tekrar eden kelimeleri tekilleştir (örn. "KOLONYA KOLONYA" -> "KOLONYA")
  text = text.replace(/\b([^\s]+)(\s+\1)+\b/gi, '$1');

  const letters = text.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
  const upperLetters = letters.replace(/[^A-ZÇĞİÖŞÜ]/g, '');
  const isMostlyUpper = letters.length > 6 && upperLetters.length / letters.length > 0.75;

  if (!isMostlyUpper) return text;

  return text
    .toLocaleLowerCase('tr-TR')
    .split(' ')
    .map((word) => {
      const upper = word.toLocaleUpperCase('tr-TR');
      if (PRODUCT_UPPER_UNITS.has(upper)) return upper;
      if (word.length <= 2 && /^(ve|de|da|bu|şu)$/i.test(word)) return word;
      return word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1);
    })
    .join(' ');
};

/** Kartlarda ham barkod / markdown kalıntılarını temizleyip kısa özet üretir */
export const cleanProductSnippet = (raw: string | undefined, maxLen = 120): string => {
  if (!raw) return '';
  let text = raw
    .replace(/\*+[_~\s]*\d{8,14}[_~\s]*\*+/g, ' ')
    .replace(/\bbarkod\s*[:\-]?\s*/gi, ' ')
    .replace(/(^|\s)\d{8,14}(\s|$)/g, ' ')
    .replace(/[*_`#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length > maxLen) {
    text = text.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
  }
  return text;
};
