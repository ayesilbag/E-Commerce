export const normalizeTurkishWhatsApp = (raw?: string): string | null => {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("90") && digits.length >= 12) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `9${digits}`;
  if (digits.length === 10) return `90${digits}`;
  return digits;
};

export const buildTelHref = (raw?: string): string | null => {
  const wa = normalizeTurkishWhatsApp(raw);
  if (!wa) return null;
  return `tel:+${wa}`;
};

export const buildProductWhatsAppHref = (
  rawPhone: string | undefined,
  productName: string,
  siteName?: string
): string | null => {
  const wa = normalizeTurkishWhatsApp(rawPhone);
  if (!wa) return null;
  const prefix = siteName ? `${siteName} üzerinden ` : "";
  const message = encodeURIComponent(
    `Merhaba, ${prefix}"${productName}" ürününün stok durumu hakkında bilgi almak istiyorum.`
  );
  return `https://wa.me/${wa}?text=${message}`;
};
