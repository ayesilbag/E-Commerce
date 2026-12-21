import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl } from "@/lib/product-utils";

const HeroBanner = () => {
  const { storefrontContent } = useSiteSettings();
  const slides = storefrontContent?.heroSlides ?? [];

  if (slides.length === 0) return null;

  const mainSlide = slides[0];
  const sideSlides = slides.slice(1, 3);
  const mainImageUrl = mainSlide.imageUrl ? getImageUrl(mainSlide.imageUrl) : "";

  return (
    <section className="pt-4 pb-3 md:pt-5 md:pb-4 bg-background">
      <div className="container-custom">
        <div className={`grid grid-cols-1 ${sideSlides.length > 0 ? "lg:grid-cols-12" : ""} gap-4 items-stretch`}>
          {/* Sol Ana Vitrin (Aydınlık, Kaydırmasız Sabit Modern Bento) */}
          <div
            className={`${
              sideSlides.length > 0 ? "lg:col-span-7" : ""
            } relative overflow-hidden rounded-2xl min-h-[290px] sm:min-h-[340px] lg:min-h-[380px] bg-white dark:bg-card border border-border/80 shadow-xs hover:shadow-md transition-shadow group flex flex-col justify-center`}
          >
            {mainImageUrl && (
              <div className="absolute inset-y-0 right-0 w-full lg:w-[62%] overflow-hidden pointer-events-none">
                <img
                  src={mainImageUrl}
                  alt={mainSlide.title}
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/35 lg:via-white/80 lg:to-white/10 dark:from-card dark:via-card/90 dark:to-card/35 lg:dark:via-card/85 lg:dark:to-transparent" />
              </div>
            )}

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-lg">
              {mainSlide.badge && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold tracking-wide mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  {mainSlide.badge}
                </span>
              )}

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 dark:text-white">
                {mainSlide.title}{" "}
                {mainSlide.highlight && (
                  <span className="text-primary block sm:inline">{mainSlide.highlight}</span>
                )}
              </h1>

              {mainSlide.subtitle && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md leading-relaxed mt-2.5 line-clamp-2">
                  {mainSlide.subtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 mt-5">
                {mainSlide.ctaLabel && mainSlide.ctaHref && (
                  <Link to={mainSlide.ctaHref}>
                    <Button className="bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs sm:text-sm px-5 py-2.5 h-auto rounded-full shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
                      {mainSlide.ctaLabel}
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Button>
                  </Link>
                )}
                {mainSlide.ctaSecondaryLabel && mainSlide.ctaSecondaryHref && (
                  <Link to={mainSlide.ctaSecondaryHref}>
                    <Button
                      variant="outline"
                      className="border-border bg-white/90 dark:bg-card/90 hover:bg-muted text-foreground font-semibold text-xs sm:text-sm px-5 py-2.5 h-auto rounded-full"
                    >
                      {mainSlide.ctaSecondaryLabel}
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="hidden lg:flex absolute bottom-4 right-4 z-10 items-center gap-1.5 bg-white/92 dark:bg-slate-900/90 backdrop-blur-md rounded-full px-3 py-1 border border-border/80 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                iyzico · 14 Gün İade
              </span>
            </div>
          </div>

          {/* Sağ: 2 Aydınlık Sabit Görsel Kart */}
          {sideSlides.length > 0 && (
            <div className="lg:col-span-5 grid grid-cols-1 gap-3.5 lg:gap-4">
              {sideSlides.map((slide, idx) => {
                const img = slide.imageUrl ? getImageUrl(slide.imageUrl) : "";
                return (
                  <Link
                    key={`${slide.title}-${idx}`}
                    to={slide.ctaHref || "/shop"}
                    className="relative overflow-hidden rounded-2xl min-h-[175px] bg-white dark:bg-card border border-border/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-center p-5 sm:p-6"
                  >
                    {img && (
                      <div className="absolute inset-y-0 right-0 w-[55%] overflow-hidden pointer-events-none">
                        <img
                          src={img}
                          alt={slide.title}
                          className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/60 to-transparent dark:from-card dark:via-card/65 dark:to-transparent" />
                      </div>
                    )}

                    <div className="relative z-10 max-w-[62%]">
                      {slide.badge && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold mb-1.5">
                          {slide.badge}
                        </span>
                      )}
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {slide.title}{" "}
                        {slide.highlight && <span className="text-primary">{slide.highlight}</span>}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:gap-2 transition-all mt-2">
                        {slide.ctaLabel || "İncele"} <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
