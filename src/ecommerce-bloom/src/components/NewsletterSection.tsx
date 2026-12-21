import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Mail, Sparkles } from "lucide-react";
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
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary via-primary to-primary/85 text-primary-foreground px-6 py-10 sm:px-12 sm:py-14 shadow-xl">
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-white/10 blur-3xl" />

          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-3 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Özel Fırsatlar &amp; Yeni Ürünler
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {newsletter.title}
              </h2>
              {newsletter.description && (
                <p className="text-white/85 text-sm leading-relaxed max-w-md mx-auto lg:mx-0">
                  {newsletter.description}
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <form
                className="flex flex-col lg:flex-row gap-2.5 bg-white p-2 rounded-2xl shadow-lg"
                onSubmit={handleSubmit}
              >
                <div className="relative flex-1 flex items-center">
                  <Mail size={16} className="absolute left-3.5 text-muted-foreground pointer-events-none" />
                  <input
                    type="email"
                    placeholder={newsletter.placeholder || "E-posta adresiniz"}
                    className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 pl-10 pr-3 py-2.5 text-sm focus:outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {newsletter.buttonLabel && (
                  <Button
                    type="submit"
                    className="bg-primary hover:opacity-90 text-primary-foreground font-bold px-6 py-2.5 text-sm h-10 rounded-xl whitespace-nowrap shadow-sm"
                    disabled={isLoading}
                  >
                    {isLoading && newsletter.submittingLabel
                      ? newsletter.submittingLabel
                      : newsletter.buttonLabel}
                  </Button>
                )}
              </form>

              {newsletter.disclaimer && (
                <p className="mt-3 text-xs text-white/75 text-center lg:text-left">
                  {newsletter.disclaimer}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewsletterSection;
