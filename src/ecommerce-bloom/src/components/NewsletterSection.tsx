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
        <div className="relative overflow-hidden rounded-[2rem] bg-[#0B1F1A] text-white px-6 py-10 sm:px-12 sm:py-14 shadow-xl">
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-teal-400/15 blur-3xl" />

          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-3 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Özel Fırsatlar &amp; Yeni Ürünler
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {newsletter.title}
              </h2>
              {newsletter.description && (
                <p className="text-emerald-50/75 text-sm leading-relaxed max-w-md mx-auto lg:mx-0">
                  {newsletter.description}
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <form
                className="flex flex-col sm:flex-row gap-2.5 bg-white/10 p-2 rounded-2xl border border-white/15 backdrop-blur-md"
                onSubmit={handleSubmit}
              >
                <div className="relative flex-1 flex items-center">
                  <Mail size={16} className="absolute left-3.5 text-emerald-300 pointer-events-none" />
                  <input
                    type="email"
                    placeholder={newsletter.placeholder || "E-posta adresiniz"}
                    className="w-full bg-transparent text-white placeholder:text-white/55 pl-10 pr-3 py-2.5 text-sm focus:outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {newsletter.buttonLabel && (
                  <Button
                    type="submit"
                    className="bg-emerald-400 hover:bg-emerald-300 text-[#071914] font-bold px-6 py-2.5 text-sm h-10 rounded-xl whitespace-nowrap"
                    disabled={isLoading}
                  >
                    {isLoading && newsletter.submittingLabel
                      ? newsletter.submittingLabel
                      : newsletter.buttonLabel}
                  </Button>
                )}
              </form>

              {newsletter.disclaimer && (
                <p className="mt-3 text-xs text-emerald-100/60 text-center lg:text-left">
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
