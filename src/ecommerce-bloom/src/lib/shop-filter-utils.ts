import { uiLabel } from "@/hooks/useAppPagesUi";
import type { LabeledOption } from "@/types/app-pages-ui";

export interface PriceRange {
  min: number;
  max: number | null;
  value: string;
  label: string;
}

export const COLOR_SWATCH: Record<string, string> = {
  Siyah: "#18181b",
  Beyaz: "#f4f4f5",
  Mavi: "#3b82f6",
  Gri: "#71717a",
  Kırmızı: "#ef4444",
  Yeşil: "#22c55e",
  Sarı: "#eab308",
  Pembe: "#ec4899",
  Mor: "#a855f7",
  Turuncu: "#f97316",
  Bej: "#d6c4a8",
  Lacivert: "#1e3a5f",
};

export function parsePriceRangeValue(value: string): { min: number; max: number | null } {
  const trimmed = value.trim();
  if (trimmed.endsWith("+")) {
    const min = Number(trimmed.slice(0, -1));
    return { min: Number.isFinite(min) ? min : 0, max: null };
  }
  const parts = trimmed.split("-").map(Number);
  if (parts.length >= 2 && Number.isFinite(parts[0])) {
    return { min: parts[0], max: Number.isFinite(parts[1]) ? parts[1] : null };
  }
  return { min: 0, max: null };
}

export function buildPriceRanges(options: LabeledOption[] | undefined): PriceRange[] {
  return (options ?? [])
    .filter((o) => o.value && uiLabel(o.label))
    .map((o) => {
      const { min, max } = parsePriceRangeValue(o.value);
      return { min, max, value: o.value, label: o.label };
    });
}
