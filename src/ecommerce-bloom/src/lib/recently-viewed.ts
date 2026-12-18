import type { Product } from "@/types";

const STORAGE_KEY = "storefront_recently_viewed_v1";
const MAX_ITEMS = 10;

export function getRecentlyViewed(excludeProductId?: string): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Product[]).filter(
      (p) => p && typeof p.id === "string" && p.id !== excludeProductId
    );
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(product: Product): void {
  if (!product?.id) return;
  try {
    const existing = getRecentlyViewed(product.id);
    const next = [product, ...existing].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function clearRecentlyViewed(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
