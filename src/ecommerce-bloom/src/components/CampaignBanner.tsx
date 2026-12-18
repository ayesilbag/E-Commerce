import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl } from "@/lib/product-utils";

function isPrimaryOnlyGradient(gradient: string): boolean {
  const stops = gradient.trim().split(/\s+/);
  return stops.length > 0 && stops.every((stop) => /^from-primary|^to-primary/.test(stop));
}

function toDarkGradient(gradient: string): string {
  if (/slate/.test(gradient)) return "dark:bg-gradient-to-br dark:from-slate-700 dark:to-slate-900";
  if (/blue|indigo/.test(gradient)) return "dark:bg-gradient-to-br dark:from-blue-600 dark:to-indigo-700";
  if (/emerald|teal/.test(gradient)) return "dark:bg-gradient-to-br dark:from-emerald-700 dark:to-teal-800";
  return "dark:bg-gradient-to-br dark:from-primary/80 dark:to-primary";
}

function getLightSurface(gradient: string, useThemeGradient: boolean): string {
  if (useThemeGradient) {
    return "bg-gradient-to-br from-primary/[0.07] via-violet-50/80 to-card border border-primary/15 shadow-sm";
  }
  if (/slate/.test(gradient)) {
    return "bg-gradient-to-br from-slate-50 to-slate-100/70 border border-slate-200/80 shadow-sm";
  }
  if (/blue|indigo/.test(gradient)) {
    return "bg-gradient-to-br from-blue-50/90 to-indigo-50/50 border border-blue-200/60 shadow-sm";
  }
  if (/emerald|teal/.test(gradient)) {
    return "bg-gradient-to-br from-emerald-50/90 to-teal-50/50 border border-emerald-200/60 shadow-sm";
  }
  return "bg-gradient-to-br from-primary/[0.07] to-card border border-primary/15 shadow-sm";
}

const LIGHT_PALETTES = [
  {
    badge: "bg-primary text-primary-foreground",
    cta: "bg-primary text-primary-foreground hover:opacity-90",
  },
  {
    badge: "bg-amber-600 text-white",
    cta: "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90",
  },
  {
    badge: "bg-emerald-600 text-white",
    cta: "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90",
  },
];

const CampaignBanner = () => {
  const { storefrontContent } = useSiteSettings();
  const banners = storefrontContent?.campaignBanners ?? [];

  if (banners.length === 0) return null;

  const primary = banners.find((b) => b.size === "large") ?? banners[0];
  const secondary = banners.filter((b) => b !== primary).filter((b) => b.size === "small");

  const renderBanner = (
    banner: (typeof banners)[number],
    className: string,
    titleClass: string,
    linkClass: string,
    fallbackIndex = 0
  ) => {
    const palette = LIGHT_PALETTES[fallbackIndex % LIGHT_PALETTES.length];
    const imageUrl = banner.imageUrl ? getImageUrl(banner.imageUrl) : "";
    const gradient = banner.gradientClass?.trim() || "from-primary to-primary/80";
    const useThemeGradient = isPrimaryOnlyGradient(gradient);
    const lightSurface = getLightSurface(gradient, useThemeGradient);
    const darkSurface = useThemeGradient ? "dark:bg-purple-violet-gradient" : toDarkGradient(gradient);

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
        className={`group relative overflow-hidden rounded-2xl ${lightSurface} ${darkSurface} dark:border-transparent ${className} border hover:shadow-md transition-all duration-300`}
      >
        <div className="relative z-10">
          {banner.badge && (
            <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-2 ${palette.badge}`}>
              {banner.badge}
            </span>
          )}
          <h3 className={`font-extrabold leading-snug mb-1 text-foreground dark:text-white ${titleClass}`}>
            {banner.title}
          </h3>
          {banner.subtitle && (
            <p className="text-xs sm:text-sm mb-3 max-w-md text-muted-foreground dark:text-white/70">{banner.subtitle}</p>
          )}
          {banner.linkLabel && (
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-white group-hover:gap-2.5 transition-all ${linkClass}`}>
              {banner.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </Link>
    );
  };

  return (
    <section className="py-6 sm:py-8 bg-muted/50">
      <div className="container-custom">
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
                  "min-h-[112px] sm:min-h-[122px] flex items-center p-5 sm:p-6",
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
