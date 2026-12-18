export const ORDER_STATUSES = [
  { value: 'Pending', label: 'Beklemede' },
  { value: 'Confirmed', label: 'Onaylandı' },
  { value: 'Processing', label: 'Hazırlanıyor' },
  { value: 'Shipped', label: 'Kargolandı' },
  { value: 'Delivered', label: 'Teslim Edildi' },
  { value: 'Cancelled', label: 'İptal Edildi' },
] as const;

export function orderStatusLabel(status: string): string {
  return ORDER_STATUSES.find((s) => s.value === status)?.label ?? status;
}
