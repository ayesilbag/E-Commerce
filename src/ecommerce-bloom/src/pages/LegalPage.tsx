import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  Headphones,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { getLegalPage, UI_CODE } from '@/services/site-settings.service';
import { resolveLegalPageContent } from '@/lib/legal-page-utils';
import { enhanceLegalHtml, scrollToLegalSection } from '@/lib/legal-page-html';
import { resolveTrustIcon } from '@/lib/trust-icons';
import type { LegalSlug } from '@/constants/legal-pages';

type LegalPageProps = {
  slug: LegalSlug;
};

const LegalPage = ({ slug }: LegalPageProps) => {
  const settings = useSiteSettings();
  const compliance = settings.paymentCompliance;
  const legalPages = compliance?.legalPages;
  const ui = settings.storefrontContent?.legalPageUi;

  const { data: apiData, isLoading, isError } = useQuery({
    queryKey: ['legal-page', UI_CODE, slug],
    queryFn: () => getLegalPage(slug),
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled: Boolean(UI_CODE),
  });

  const fallback = resolveLegalPageContent(slug, compliance, legalPages);
  const title = apiData?.title?.trim() || fallback.title;
  const rawContent = apiData?.content?.trim() || fallback.content;

  const { html: content, toc } = useMemo(
    () => (rawContent ? enhanceLegalHtml(rawContent) : { html: '', toc: [] }),
    [rawContent],
  );

  const primaryEmail = settings.emails?.[0];
  const primaryPhone = settings.phones?.[0];
  const primaryAddress = settings.address ?? undefined;
  const brandLabel = settings.siteName || settings.name || 'Kurumsal';
  const trustItems = settings.storefrontContent?.trustItems ?? [];
  const isAboutPage = slug === 'hakkimizda';

  if (isAboutPage) {
    const aboutHighlights = [
      {
        icon: ShieldCheck,
        title: 'Güvenli Ödeme Altyapısı',
        desc: '3D Secure ve iyzico güvencesiyle tüm siparişleriniz koruma altındadır.',
      },
      {
        icon: Truck,
        title: 'Hızlı & Özenli Teslimat',
        desc: 'Siparişleriniz özenle paketlenir ve en kısa sürede kargoya teslim edilir.',
      },
      {
        icon: Headphones,
        title: 'Çözüm Odaklı Destek',
        desc: 'Alışveriş öncesi ve sonrasında her adımda yanınızdayız.',
      },
    ];

    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />

        <main className="flex-1 container-custom px-4 sm:px-6 py-6 md:py-10 space-y-6 md:space-y-8">
          {/* Modern Aydınlık Kurumsal Hero */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-primary/[0.04] to-primary/[0.10] dark:from-card dark:via-card dark:to-primary/15 border border-primary/15 p-7 sm:p-10 md:p-12 shadow-xs">
            <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-primary/12 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-primary/10 blur-3xl" />

            <div className="relative z-10 max-w-3xl space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold tracking-wide">
                <Building2 className="w-3.5 h-3.5" />
                {brandLabel}
              </span>

              <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
                {title || 'Hakkımızda'}
              </h1>

              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
                Güvenilir, şeffaf ve modern online alışveriş deneyimini herkes için ulaşılabilir kılmak için buradayız.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/shop">
                  <Button className="bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs sm:text-sm px-6 py-2.5 h-auto rounded-full shadow-sm">
                    Mağazayı Keşfet
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button
                    variant="outline"
                    className="border-border bg-white/90 dark:bg-card hover:bg-muted text-foreground font-semibold text-xs sm:text-sm px-6 py-2.5 h-auto rounded-full"
                  >
                    İletişime Geç
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          {/* Admin'den Gelen Güven / Değer Kartları */}
          {trustItems.length > 0 && (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {trustItems.map(({ icon, title: itemTitle, subtitle }) => {
                const Icon = resolveTrustIcon(icon);
                return (
                  <div
                    key={`${icon}-${itemTitle}`}
                    className="rounded-2xl bg-card border border-border/80 p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-primary/30 transition-all flex items-start gap-3.5"
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                        {itemTitle}
                      </h2>
                      {subtitle && (
                        <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-1">
                          {subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Ana İçerik + Yan Bilgi Kartı */}
          {isLoading && !content ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-64 bg-muted rounded-3xl" />
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Sol: Admin'den Yönetilen Hakkımızda Metni */}
              <article className="lg:col-span-8 bg-card rounded-3xl border border-border/80 shadow-xs p-6 sm:p-8 md:p-10">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary mb-4">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Hikayemiz &amp; Değerlerimiz</span>
                </div>

                {content ? (
                  <div
                    className="legal-content prose prose-slate prose-sm sm:prose-base max-w-none dark:prose-invert prose-headings:font-bold prose-headings:tracking-tight prose-p:leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: content }}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {ui?.emptyStateDescription || 'Kurumsal içerik yakında güncellenecektir.'}
                  </p>
                )}
              </article>

              {/* Sağ: Neden Biz + Hızlı İletişim */}
              <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                <div className="bg-card rounded-3xl border border-border/80 shadow-xs p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <Award className="w-4 h-4" />
                    </div>
                    <h2 className="text-base font-extrabold text-foreground">Neden Bizi Tercih Etmelisiniz?</h2>
                  </div>

                  <div className="space-y-3.5">
                    {aboutHighlights.map(({ icon: Icon, title: hTitle, desc }) => (
                      <div key={hTitle} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-muted text-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{hTitle}</h3>
                          <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {(primaryEmail || primaryPhone || primaryAddress) && (
                  <div className="bg-card rounded-3xl border border-border/80 shadow-xs p-6 space-y-4">
                    <h2 className="text-base font-extrabold text-foreground">
                      {ui?.contactBlockTitle || 'Bize Ulaşın'}
                    </h2>

                    <div className="space-y-3">
                      {primaryEmail && (
                        <a
                          href={`mailto:${primaryEmail}`}
                          className="flex items-center gap-3 rounded-xl border border-border/80 p-3 hover:border-primary/40 hover:bg-muted/40 transition-colors"
                        >
                          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Mail className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-muted-foreground">
                              {ui?.emailLabel || 'E-posta'}
                            </p>
                            <p className="text-xs sm:text-sm font-semibold text-foreground break-all">
                              {primaryEmail}
                            </p>
                          </div>
                        </a>
                      )}

                      {primaryPhone && (
                        <a
                          href={`tel:${primaryPhone.replace(/\s/g, '')}`}
                          className="flex items-center gap-3 rounded-xl border border-border/80 p-3 hover:border-primary/40 hover:bg-muted/40 transition-colors"
                        >
                          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Phone className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-muted-foreground">
                              {ui?.phoneLabel || 'Telefon'}
                            </p>
                            <p className="text-xs sm:text-sm font-semibold text-foreground">
                              {primaryPhone}
                            </p>
                          </div>
                        </a>
                      )}

                      {primaryAddress && (
                        <div className="flex items-start gap-3 rounded-xl border border-border/80 p-3">
                          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-muted-foreground">Adres</p>
                            <p className="text-xs text-foreground leading-relaxed">{primaryAddress}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    <Link to={ui?.contactFormHref || '/contact'} className="block">
                      <Button className="w-full bg-primary hover:opacity-90 text-primary-foreground rounded-xl font-bold text-xs h-10">
                        {ui?.contactFormButtonLabel || 'İletişim Formuna Git'}
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  </div>
                )}
              </aside>
            </div>
          )}
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 container-custom px-4 sm:px-6 py-8 md:py-12">
        {isLoading && !content && (
          <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
            <div className="h-12 bg-muted rounded-lg w-1/3" />
            <div className="h-96 bg-muted rounded-xl" />
          </div>
        )}

        {!isLoading && !content && (isError || !rawContent) && ui?.emptyStateTitle && (
          <div className="max-w-lg mx-auto text-center py-16 px-6 bg-card rounded-xl border border-border">
            <h1 className="text-base font-semibold text-foreground mb-2">{ui.emptyStateTitle}</h1>
            {ui.emptyStateDescription && (
              <p className="text-sm text-muted-foreground">{ui.emptyStateDescription}</p>
            )}
          </div>
        )}

        {content && (
          <div className="max-w-4xl mx-auto space-y-6">
            {toc.length > 1 && ui?.tocTitle && (
              <nav
                aria-label={ui.tocTitle}
                className="bg-card rounded-xl border border-border p-5 md:p-6"
              >
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  {ui.tocTitle}
                </h2>
                <ol className="grid sm:grid-cols-2 gap-2">
                  {toc.map((item, index) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => scrollToLegalSection(item.id)}
                        className="w-full text-left text-base text-muted-foreground hover:text-primary transition-colors flex items-start gap-2 py-1"
                      >
                        <span className="text-primary font-medium shrink-0">
                          {String(index + 1).padStart(2, '0')}.
                        </span>
                        <span>{item.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <article className="bg-card rounded-xl border border-border shadow-sm p-6 md:p-8 lg:p-10">
              {title && (
                <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-6 md:mb-8 pb-4 border-b border-border">
                  {title}
                </h1>
              )}
              <div
                className="legal-content prose prose-base md:prose-lg max-w-none dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </article>

            {(primaryEmail || primaryPhone) && ui?.contactBlockTitle && (
              <section className="bg-card rounded-xl border border-border p-6 md:p-8">
                <h2 className="text-lg font-semibold text-foreground mb-2">
                  {ui.contactBlockTitle}
                </h2>
                {ui.contactBlockDescription && (
                  <p className="text-base text-muted-foreground mb-6">
                    {ui.contactBlockDescription}
                  </p>
                )}

                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  {primaryEmail && ui.emailLabel && (
                    <a
                      href={`mailto:${primaryEmail}`}
                      className="flex items-start gap-3 rounded-lg border border-border p-4 hover:border-primary transition-colors"
                    >
                      <div className="bg-primary/15 p-3 rounded-full shrink-0">
                        <Mail className="text-primary w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{ui.emailLabel}</p>
                        <p className="text-base text-muted-foreground break-all">{primaryEmail}</p>
                      </div>
                    </a>
                  )}
                  {primaryPhone && ui.phoneLabel && (
                    <a
                      href={`tel:${primaryPhone.replace(/\s/g, '')}`}
                      className="flex items-start gap-3 rounded-lg border border-border p-4 hover:border-primary transition-colors"
                    >
                      <div className="bg-primary/15 p-3 rounded-full shrink-0">
                        <Phone className="text-primary w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{ui.phoneLabel}</p>
                        <p className="text-base text-muted-foreground">{primaryPhone}</p>
                      </div>
                    </a>
                  )}
                </div>

                {ui.contactFormButtonLabel && ui.contactFormHref && (
                  <Link to={ui.contactFormHref}>
                    <Button className="btn-gradient w-full sm:w-auto">
                      {ui.contactFormButtonLabel}
                    </Button>
                  </Link>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default LegalPage;
