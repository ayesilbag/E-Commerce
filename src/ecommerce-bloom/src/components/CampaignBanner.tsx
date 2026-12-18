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

function getLightBadgeClass(gradient: string, useThemeGradient: boolean): string {
  if (useThemeGradient) return "bg-primary/10 text-primary";
  if (/slate/.test(gradient)) return "bg-slate-200/70 text-slate-700";
  if (/blue|indigo/.test(gradient)) return "bg-blue-100 text-blue-700";
  if (/emerald|teal/.test(gradient)) return "bg-emerald-100 text-emerald-700";
  return "bg-primary/10 text-primary";
}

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
    linkClass: string
  ) => {
    const imageUrl = banner.imageUrl ? getImageUrl(banner.imageUrl) : "";
    const gradient = banner.gradientClass?.trim() || "from-primary to-primary/80";
    const useThemeGradient = isPrimaryOnlyGradient(gradient);
    const lightSurface = getLightSurface(gradient, useThemeGradient);
    const lightBadge = getLightBadgeClass(gradient, useThemeGradient);
    const darkSurface = useThemeGradient ? "dark:bg-purple-violet-gradient" : toDarkGradient(gradient);

    return (
      <Link
        to={banner.href || "/shop"}
        className={`group relative overflow-hidden rounded-2xl ${lightSurface} ${darkSurface} dark:border-transparent dark:shadow-none border hover:shadow-md dark:hover:shadow-xl hover:border-primary/25 dark:hover:border-transparent transition-all duration-300 ${className}`}
      >
        {imageUrl && (
          <img
            src={imageUrl}
            alt={banner.title}
            className="absolute inset-0 w-full h-full object-cover opacity-[0.06] dark:opacity-20 group-hover:opacity-[0.1] dark:group-hover:opacity-25 group-hover:scale-105 transition-all duration-500"
          />
        )}
        <div className="relative z-10">
          {banner.badge && (
            <span
              className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mb-2 backdrop-blur-sm ${lightBadge} dark:bg-white/20 dark:text-white`}
            >
              {banner.badge}
            </span>
          )}
          <h3
            className={`text-foreground dark:text-white font-bold leading-tight mb-1 ${titleClass}`}
          >
            {banner.title}
          </h3>
          {banner.subtitle && (
            <p className="text-muted-foreground dark:text-white/70 text-xs mb-3">{banner.subtitle}</p>
          )}
          {banner.linkLabel && (
            <span
              className={`inline-flex items-center gap-1 text-primary dark:text-white text-xs font-semibold group-hover:gap-2 transition-all ${linkClass}`}
            >
              {banner.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </Link>
    );
  };

  return (
    <section className="py-6 sm:py-8">
      <div className="container-custom">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {renderBanner(
            primary,
            "min-h-[140px] sm:min-h-[160px] flex items-end p-5 sm:p-6",
            "text-lg sm:text-xl",
            ""
          )}
          {secondary.length > 0 && (
            <div className="grid grid-rows-2 gap-3 sm:gap-4">
              {secondary.slice(0, 2).map((banner) =>
                renderBanner(
                  banner,
                  "min-h-[64px] sm:min-h-[72px] flex items-center px-5 sm:px-6",
                  "text-sm sm:text-base",
                  "mt-0.5"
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
