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

  const LIGHT_PALETTES = [
    {
      card: "bg-gradient-to-br from-[#EFF6FF] via-[#E0EDFF] to-[#DBEAFE] dark:from-blue-950/60 dark:to-slate-900 border-blue-200/80 dark:border-blue-800/50",
      badge: "bg-primary text-primary-foreground",
      title: "text-slate-900 dark:text-white",
      subtitle: "text-slate-600 dark:text-slate-300",
      cta: "bg-primary text-primary-foreground hover:opacity-90",
    },
    {
      card: "bg-gradient-to-br from-[#FFF7ED] via-[#FFEDD5] to-[#FED7AA]/70 dark:from-amber-950/50 dark:to-slate-900 border-amber-200/80 dark:border-amber-800/50",
      badge: "bg-amber-600 text-white",
      title: "text-slate-900 dark:text-white",
      subtitle: "text-slate-600 dark:text-slate-300",
      cta: "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90",
    },
    {
      card: "bg-gradient-to-br from-[#F0FDF4] via-[#DCFCE7] to-[#D1FAE5]/70 dark:from-emerald-950/50 dark:to-slate-900 border-emerald-200/80 dark:border-emerald-800/50",
      badge: "bg-emerald-600 text-white",
      title: "text-slate-900 dark:text-white",
      subtitle: "text-slate-600 dark:text-slate-300",
      cta: "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90",
    },
  ];

  const renderBanner = (
    banner: (typeof banners)[number],
    className: string,
    titleClass: string,
    linkClass: string,
    fallbackIndex = 0
  ) => {
    const palette = LIGHT_PALETTES[fallbackIndex % LIGHT_PALETTES.length];
    const imageUrl = banner.imageUrl ? getImageUrl(banner.imageUrl) : "";

    if (imageUrl) {
      return (
        <Link
          key={`${banner.title}-${fallbackIndex}`}
          to={banner.href || "/shop"}
          className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-card ${className} border border-border/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300`}
        >
          <div className="absolute inset-y-0 right-0 w-[56%] overflow-hidden pointer-events-none">
            <img
              src={imageUrl}
              alt={banner.title}
              loading="lazy"
              className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 to-transparent dark:from-card dark:via-card/50 dark:to-transparent" />
          </div>
          <div className="relative z-10 max-w-[68%]">
            {banner.badge && (
              <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1.5 ${palette.badge}`}>
                {banner.badge}
              </span>
            )}
            <h3 className={`font-extrabold leading-snug mb-1 text-slate-900 dark:text-white ${titleClass}`}>
              {banner.title}
            </h3>
            {banner.subtitle && (
              <p className="text-xs sm:text-sm mb-2.5 max-w-md text-slate-600 dark:text-slate-300 line-clamp-2">
                {banner.subtitle}
              </p>
            )}
            {banner.linkLabel && (
              <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold px-4 py-1.5 rounded-full group-hover:gap-2.5 transition-all shadow-2xs ${palette.cta} ${linkClass}`}>
                {banner.linkLabel} <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </span>
            )}
          </div>
        </Link>
      );
    }

    return (
      <Link
        key={`${banner.title}-${fallbackIndex}`}
        to={banner.href || "/shop"}
        className={`group relative overflow-hidden rounded-2xl ${palette.card} ${className} border shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200`}
      >
        <div className="pointer-events-none absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-white/50 dark:bg-white/5 blur-2xl" />
        <div className="relative z-10">
          {banner.badge && (
            <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-2.5 ${palette.badge}`}>
              {banner.badge}
            </span>
          )}
          <h3 className={`font-extrabold leading-snug mb-1.5 ${palette.title} ${titleClass}`}>{banner.title}</h3>
          {banner.subtitle && (
            <p className={`text-xs sm:text-sm mb-3.5 max-w-md ${palette.subtitle}`}>{banner.subtitle}</p>
          )}
          {banner.linkLabel && (
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-1.5 rounded-full group-hover:gap-2.5 transition-all shadow-2xs ${palette.cta} ${linkClass}`}>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          {renderBanner(
            primary,
            "min-h-[210px] sm:min-h-[256px] flex items-end p-5 sm:p-7",
            "text-lg sm:text-2xl",
            ""
          )}
          {secondary.length > 0 && (
            <div className="grid grid-rows-2 gap-3.5 sm:gap-4">
              {secondary.slice(0, 2).map((banner, idx) =>
                renderBanner(
                  banner,
                  "min-h-[112px] sm:min-h-[122px] flex items-center p-5 sm:p-6 hover:shadow-md",
                  "text-sm sm:text-base",
                  "mt-1",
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
