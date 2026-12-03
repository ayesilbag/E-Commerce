import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { resolveTrustIcon } from "@/lib/trust-icons";

const TrustBar = () => {
  const { storefrontContent } = useSiteSettings();
  const items = storefrontContent?.trustItems ?? [];

  if (items.length === 0) return null;

  return (
    <section className="py-2 sm:py-3 bg-background">
      <div className="container-custom px-4 sm:px-6">
        <div className="rounded-2xl bg-card border border-border/80 shadow-xs p-2 sm:p-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
          {items.map(({ icon, title, subtitle }) => {
            const Icon = resolveTrustIcon(icon);
            return (
              <div
                key={`${icon}-${title}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/70 transition-colors"
              >
                <div className="shrink-0 w-9 h-9 rounded-full bg-[#0B1F1A] text-emerald-400 flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-foreground leading-tight">{title}</p>
                  {subtitle && (
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 hidden sm:block truncate">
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
