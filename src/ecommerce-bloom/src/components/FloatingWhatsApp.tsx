import { MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";

const normalizeTurkishWhatsApp = (raw?: string): string | null => {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("90") && digits.length >= 12) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `9${digits}`;
  if (digits.length === 10) return `90${digits}`;
  return digits;
};

const FloatingWhatsApp = () => {
  const settings = useSiteSettings();
  const phone = normalizeTurkishWhatsApp(settings.phones?.[0]);
  if (!phone) return null;

  const message = encodeURIComponent(
    `Merhaba, ${settings.siteName || "Bizden Al Bizden Sat"} üzerinden bilgi almak istiyorum.`
  );
  const href = `https://wa.me/${phone}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Canlı Destek"
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 right-3 lg:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs sm:text-sm px-3.5 py-3 lg:px-4 lg:py-3 shadow-lg shadow-emerald-950/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
    >
      <MessageCircle className="w-5 h-5 fill-white/15 shrink-0" />
      <span className="hidden lg:inline">WhatsApp Destek</span>
    </a>
  );
};

export default FloatingWhatsApp;
