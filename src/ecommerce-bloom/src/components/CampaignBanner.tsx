import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl } from "@/lib/product-utils";

const CampaignBanner = () => {
  const { storefrontContent } = useSiteSettings();
  const banners = storefrontContent?.campaignBanners ?? [];

  if (banners.length === 0) return null;

  const primary = banners.find((b) => b.size === "large") ?? banners[0];
  const secondary = banners.filter((b) => b !== primary).filter((b) => b.size === "small");

  const FALLBACK_GRADIENTS = [
    "from-emerald-600 via-emerald-700 to-teal-800",
    "from-slate-800 via-slate-900 to-emerald-950",
    "from-teal-600 via-teal-700 to-emerald-900",
  ];

  const renderBanner = (
    banner: (typeof banners)[number],
    className: string,
    titleClass: string,
    linkClass: string,
    fallbackIndex = 0
  ) => {
    const imageUrl = banner.imageUrl ? getImageUrl(banner.imageUrl) : "";
    const gradient = FALLBACK_GRADIENTS[fallbackIndex % FALLBACK_GRADIENTS.length];

    return (
      <Link
        key={`${banner.title}-${fallbackIndex}`}
        to={banner.href || "/shop"}
        className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${gradient} ${className} border border-white/15 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300`}
      >
        {imageUrl && (
          <img
            src={imageUrl}
            alt={banner.title}
            className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-30 group-hover:scale-105 transition-all duration-500"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent pointer-events-none" />
        <div className="relative z-10">
          {banner.badge && (
            <span className="inline-block bg-white/20 border border-white/25 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full mb-2.5 backdrop-blur-md">
              {banner.badge}
            </span>
          )}
          <h3 className={`text-white font-bold leading-snug mb-1.5 drop-shadow-xs ${titleClass}`}>{banner.title}</h3>
          {banner.subtitle && (
            <p className="text-white/85 text-xs sm:text-sm mb-3.5 max-w-md">{banner.subtitle}</p>
          )}
          {banner.linkLabel && (
            <span className={`inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold px-3.5 py-1.5 rounded-full group-hover:gap-2.5 transition-all ${linkClass}`}>
              {banner.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </Link>
    );
  };

  return (
    <section className="py-6 sm:py-8 bg-muted/50">
      <div className="container-custom px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {renderBanner(
            primary,
            "min-h-[140px] sm:min-h-[160px] flex items-end p-5 sm:p-6",
            "text-lg sm:text-xl",
            ""
          )}
          {secondary.length > 0 && (
            <div className="grid grid-rows-2 gap-3 sm:gap-4">
              {secondary.slice(0, 2).map((banner, idx) =>
                renderBanner(
                  banner,
                  "min-h-[64px] sm:min-h-[72px] flex items-center px-5 sm:px-6 hover:shadow-lg",
                  "text-sm sm:text-base",
                  "mt-0.5",
                  idx + 1
                )
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default CampaignBanner;
