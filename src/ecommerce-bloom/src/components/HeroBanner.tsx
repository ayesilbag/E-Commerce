import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl } from "@/lib/product-utils";

const HeroBanner = () => {
  const { storefrontContent } = useSiteSettings();
  const slides = storefrontContent?.heroSlides ?? [];
  const [current, setCurrent] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const goTo = useCallback(
    (index: number) => {
      if (isAnimating || slides.length === 0) return;
      setIsAnimating(true);
      setCurrent((index + slides.length) % slides.length);
      setTimeout(() => setIsAnimating(false), 350);
    },
    [isAnimating, slides.length]
  );

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(next, 5500);
    return () => clearInterval(timer);
  }, [next, slides.length]);

  useEffect(() => {
    if (current >= slides.length) setCurrent(0);
  }, [current, slides.length]);

  if (slides.length === 0) return null;

  const slide = slides[current];
  const imageUrl = slide.imageUrl ? getImageUrl(slide.imageUrl) : "";

  return (
    <section className="pt-4 pb-6 md:pt-6 md:pb-8 bg-background">
      <div className="container-custom px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-4 md:gap-5 items-stretch">
          {/* Sol: Koyu Zümrüt / Obsidyen Editorial Kart */}
          <div className="lg:col-span-7 relative overflow-hidden rounded-[2rem] bg-[#0B1F1A] text-white p-7 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[340px] md:min-h-[420px] shadow-xl">
            <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-teal-400/15 blur-3xl" />

            <div className="relative z-10 space-y-5">
              {slide.badge && (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {slide.badge}
                </span>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-[3rem] font-extrabold leading-[1.08] tracking-tight text-white">
                {slide.title}{" "}
                {slide.highlight && (
                  <span className="text-emerald-300 block sm:inline">
                    {slide.highlight}
                  </span>
                )}
              </h1>

              {slide.subtitle && (
                <p className="text-sm sm:text-base text-emerald-50/75 max-w-xl leading-relaxed">
                  {slide.subtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {slide.ctaLabel && slide.ctaHref && (
                  <Link to={slide.ctaHref}>
                    <Button className="bg-emerald-400 hover:bg-emerald-300 text-[#071914] font-bold text-sm px-6 py-3 h-auto rounded-full shadow-lg shadow-emerald-950/40 transition-all hover:-translate-y-0.5">
                      {slide.ctaLabel}
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Button>
                  </Link>
                )}
                {slide.ctaSecondaryLabel && slide.ctaSecondaryHref && (
                  <Link to={slide.ctaSecondaryHref}>
                    <Button
                      variant="outline"
                      className="border-white/25 bg-white/5 hover:bg-white/15 text-white hover:text-white font-semibold text-sm px-6 py-3 h-auto rounded-full backdrop-blur-sm"
                    >
                      {slide.ctaSecondaryLabel}
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {slides.length > 1 && (
              <div className="relative z-10 flex items-center justify-between pt-8 mt-6 border-t border-white/10">
                <div className="flex items-center gap-2">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => goTo(i)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === current ? "w-8 bg-emerald-400" : "w-2 bg-white/30 hover:bg-white/50"
                      }`}
                      aria-label={`Slayt ${i + 1}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={prev}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
                    aria-label="Önceki slayt"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={next}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
                    aria-label="Sonraki slayt"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sağ: Görsel Bento Vitrin Kartı */}
          <div className="lg:col-span-5 relative overflow-hidden rounded-[2rem] bg-[#EAE7DF] min-h-[260px] md:min-h-[420px] border border-border/80 shadow-lg group">
            {imageUrl ? (
              <img
                key={current}
                src={imageUrl}
                alt={slide.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                style={{ opacity: isAnimating ? 0 : 1, transition: "opacity 0.35s ease, transform 0.7s ease" }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-900 to-teal-800" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 bg-white/90 dark:bg-[#0B1F1A]/90 backdrop-blur-md rounded-2xl px-4 py-3 border border-white/50 shadow-md">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground leading-tight">Sıfır Risk · Havuz Hesap Güvencesi</p>
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">3D Secure, iyzico ve 14 gün koşulsuz iade</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
