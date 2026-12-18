import type { Product } from '@/types';

export const getApiBaseUrl = () =>
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '' : 'https://e-commerce.digitalep.net');

export const getApiOrigin = () =>
  import.meta.env.VITE_API_ORIGIN ||
  getApiBaseUrl().replace(/\/api\/?$/, '') ||
  (import.meta.env.DEV ? '' : 'https://e-commerce.digitalep.net');

export const PLACEHOLDER_IMAGE = '/placeholder.svg';

export const getImageUrl = (path: string | undefined): string => {
  if (!path || path === PLACEHOLDER_IMAGE || path.endsWith(PLACEHOLDER_IMAGE)) {
    return PLACEHOLDER_IMAGE;
  }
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
    images = [PLACEHOLDER_IMAGE];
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
  if (!image) return PLACEHOLDER_IMAGE;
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

/** 7 gün aynı saat ise "Pazartesi – Pazar: 08:00 – 21:00" şeklinde düzgün özetler */
export const summarizeWorkingHours = (hours: string[]): string[] => {
  if (!hours || hours.length < 5) return hours ?? [];
  const timeParts = hours.map((line) => {
    const m = line.match(/(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/);
    if (!m) return null;
    const start = `${m[1].padStart(2, '0')}:${m[2]}`;
    const end = `${m[3].padStart(2, '0')}:${m[4]}`;
    return `${start} – ${end}`;
  });
  if (timeParts.every((t) => t && t === timeParts[0])) {
    return [`Pazartesi – Pazar: ${timeParts[0]}`];
  }
  return hours;
};

/** Kartlarda ham barkod / markdown kalıntılarını ve başlık tekrarını temizleyip kısa özet üretir */
export const cleanProductSnippet = (
  raw: string | undefined,
  maxLen = 120,
  titleToAvoid?: string
): string => {
  if (!raw) return '';
  let text = raw
    .replace(/\*+[_~\s]*\d{8,14}[_~\s]*\*+/g, ' ')
    .replace(/\bbarkod\s*[:\-]?\s*/gi, ' ')
    .replace(/(^|\s)\d{8,14}(\s|$)/g, ' ')
    .replace(/[*_`#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';

  // Açıklama ürün başlığını tekrar ediyorsa kartta kalabalık yapmamak için gizle
  if (titleToAvoid) {
    const norm = (s: string) =>
      s
        .toLocaleLowerCase('tr-TR')
        .replace(/[^a-z0-9çğıöşü\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const nText = norm(text);
    const nTitle = norm(titleToAvoid);
    if (nText === nTitle || nText.includes(nTitle) || nTitle.includes(nText)) {
      return '';
    }
    const titleWords = new Set(nTitle.split(' ').filter((w) => w.length > 2));
    const textWords = nText.split(' ').filter((w) => w.length > 2);
    if (textWords.length > 0 && titleWords.size > 0) {
      const overlap = textWords.filter((w) => titleWords.has(w)).length / textWords.length;
      if (overlap >= 0.65) return '';
    }
  }

  if (text.length > maxLen) {
    text = text.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
  }
  return text;
};
