import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
      setTimeout(() => setIsAnimating(false), 400);
    },
    [isAnimating, slides.length]
  );

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [next, slides.length]);

  useEffect(() => {
    if (current >= slides.length) setCurrent(0);
  }, [current, slides.length]);

  if (slides.length === 0) return null;

  const slide = slides[current];
  const bgClass = slide.backgroundClass?.trim() || "from-primary/10 to-primary/20";
  const imageUrl = slide.imageUrl ? getImageUrl(slide.imageUrl) : "";

  return (
    <section className={`relative bg-gradient-to-br ${bgClass} overflow-hidden transition-all duration-500 border-b border-border/60`}>
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl" />

      <div className={`container-custom relative z-10 grid md:grid-cols-2 items-center gap-6 md:gap-10 py-8 md:py-14 lg:py-16 px-4 sm:px-6 ${slides.length > 1 ? "md:px-14 lg:px-16 pb-14 md:pb-16" : ""}`}>
        <div className="flex flex-col justify-center space-y-4 lg:space-y-5 order-2 md:order-1">
          {slide.badge && (
            <span className="inline-flex items-center gap-2 w-fit px-3.5 py-1.5 bg-background/90 backdrop-blur-md text-primary rounded-full text-xs font-semibold border border-primary/25 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              {slide.badge}
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.85rem] font-extrabold leading-[1.12] tracking-tight text-foreground">
            {slide.title}{" "}
            {slide.highlight && (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/70">
                {slide.highlight}
              </span>
            )}
          </h1>
          {slide.subtitle && (
            <p className="text-sm md:text-base text-muted-foreground max-w-lg leading-relaxed">
              {slide.subtitle}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {slide.ctaLabel && slide.ctaHref && (
              <Link to={slide.ctaHref}>
                <Button className="btn-gradient text-sm font-semibold px-6 py-3 h-auto rounded-xl">
                  {slide.ctaLabel}
                </Button>
              </Link>
            )}
            {slide.ctaSecondaryLabel && slide.ctaSecondaryHref && (
              <Link to={slide.ctaSecondaryHref}>
                <Button variant="outline" className="text-sm font-semibold px-6 py-3 h-auto rounded-xl bg-background/85 backdrop-blur-sm hover:bg-background border-border/80">
                  {slide.ctaSecondaryLabel}
                </Button>
              </Link>
            )}
          </div>
        </div>

        {imageUrl && (
          <div className="relative flex items-center justify-center order-1 md:order-2 min-h-[210px] sm:min-h-[270px] md:min-h-[340px]">
            <div className="absolute inset-3 bg-primary/15 rounded-3xl blur-2xl" />
            <div className="relative z-10 w-full p-1.5 rounded-3xl bg-background/60 backdrop-blur-sm border border-border/70 shadow-2xl">
              <img
                key={current}
                src={imageUrl}
                alt={slide.title}
                className="w-full h-[200px] sm:h-[260px] md:h-[320px] lg:h-[370px] object-cover rounded-[1.2rem]"
                style={{ opacity: isAnimating ? 0 : 1, transition: "opacity 0.4s ease" }}
              />
            </div>
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            className="hidden md:flex absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 items-center justify-center bg-background/90 hover:bg-background rounded-full shadow-md border border-border transition-all"
            aria-label="Önceki slayt"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <button
            onClick={next}
            className="hidden md:flex absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 items-center justify-center bg-background/90 hover:bg-background rounded-full shadow-md border border-border transition-all"
            aria-label="Sonraki slayt"
          >
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-3 z-20">
            <button
              onClick={prev}
              className="md:hidden w-7 h-7 flex items-center justify-center bg-background/90 hover:bg-background rounded-full shadow-sm border border-border"
              aria-label="Önceki slayt"
            >
              <ChevronLeft className="w-4 h-4 text-foreground" />
            </button>
            <div className="flex gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  className={`transition-all duration-300 rounded-full ${
                    i === current ? "w-6 h-2 bg-primary" : "w-2 h-2 bg-muted-foreground/40 hover:bg-muted-foreground/60"
                  }`}
                  aria-label={`Slayt ${i + 1}`}
                />
              ))}
            </div>
            <button
              onClick={next}
              className="md:hidden w-7 h-7 flex items-center justify-center bg-background/90 hover:bg-background rounded-full shadow-sm border border-border"
              aria-label="Sonraki slayt"
            >
              <ChevronRight className="w-4 h-4 text-foreground" />
            </button>
          </div>
        </>
      )}
    </section>
  );
};

export default HeroBanner;
