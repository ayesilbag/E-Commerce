import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { subscribeNewsletter } from "@/services/newsletter.service";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";

const NewsletterSection = () => {
  const { storefrontContent } = useSiteSettings();
  const newsletter = storefrontContent?.newsletter;
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!newsletter?.title) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      if (newsletter.errorTitle && newsletter.emptyEmailMessage) {
        toast.error(newsletter.errorTitle, { description: newsletter.emptyEmailMessage });
      }
      return;
    }

    setIsLoading(true);
    try {
      await subscribeNewsletter({ email });
      if (newsletter.successTitle) {
        toast.success(newsletter.successTitle, {
          description: newsletter.successDescription || undefined,
        });
      }
      setEmail("");
    } catch (error) {
      const msg = error instanceof Error ? error.message : newsletter.errorTitle;
      if (newsletter.errorTitle) {
        toast.error(newsletter.errorTitle, { description: msg || undefined });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="py-10 md:py-14 bg-background">
      <div className="container-custom px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-card border border-primary/20 px-5 py-10 sm:px-10 sm:py-12 text-center shadow-sm">
          <div className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-primary/15 border border-primary/20 rounded-2xl mb-4">
              <Mail size={22} className="text-primary" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight mb-2">
              {newsletter.title}
            </h2>
            {newsletter.description && (
              <p className="text-muted-foreground mb-6 max-w-lg mx-auto text-sm leading-relaxed">
                {newsletter.description}
              </p>
            )}

            <form
              className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto"
              onSubmit={handleSubmit}
            >
              <input
                type="email"
                placeholder={newsletter.placeholder || undefined}
                className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {newsletter.buttonLabel && (
              <Button
                type="submit"
                className="btn-gradient px-6 py-2.5 text-sm font-semibold h-10 rounded-xl whitespace-nowrap"
                disabled={isLoading}
              >
                {isLoading && newsletter.submittingLabel
                  ? newsletter.submittingLabel
                  : newsletter.buttonLabel}
              </Button>
              )}
            </form>

            {newsletter.disclaimer && (
              <p className="mt-3.5 text-xs text-muted-foreground">
                {newsletter.disclaimer}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewsletterSection;
