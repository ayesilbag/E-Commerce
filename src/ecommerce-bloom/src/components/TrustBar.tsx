import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { resolveTrustIcon } from "@/lib/trust-icons";

const TrustBar = () => {
  const { storefrontContent } = useSiteSettings();
  const items = storefrontContent?.trustItems ?? [];

  if (items.length === 0) return null;

  return (
    <section className="py-5 sm:py-6 bg-background border-b border-border/60">
      <div className="container-custom px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map(({ icon, title, subtitle }) => {
            const Icon = resolveTrustIcon(icon);
            return (
              <div
                key={`${icon}-${title}`}
                className="group flex items-center gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-card border border-border/80 shadow-xs hover:shadow-md hover:border-primary/30 hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary/10 group-hover:bg-primary/15 flex items-center justify-center transition-colors">
                  <Icon className="w-5 h-5 text-primary" strokeWidth={1.85} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">{title}</p>
                  {subtitle && (
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-snug mt-0.5 hidden sm:block line-clamp-2">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrustBar;
