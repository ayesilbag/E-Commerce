import { Link } from "react-router-dom";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getImageUrl, summarizeWorkingHours } from "@/lib/product-utils";
import { PAYMENT_LEGAL_LINKS, resolveLegalPath, resolveLegalTitle } from "@/lib/legal-page-utils";
import SocialLinks from "@/components/SocialLinks";
import PaymentComplianceLogos from "@/components/PaymentComplianceLogos";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const settings = useSiteSettings();
  const legalPages = settings.paymentCompliance?.legalPages;
  const nav = settings.storefrontContent?.footerNav;
  const logoUrl = settings.logoUrl ? getImageUrl(settings.logoUrl) : null;
  const hasSocialLinks = Object.values(settings.socialLinks ?? {}).some(Boolean);
  const quickLinks = nav?.quickLinks ?? [];
  const serviceLinks = nav?.customerServiceLinks ?? [];
  const hasContactData =
    Boolean(settings.address) ||
    settings.phones.length > 0 ||
    settings.emails.length > 0 ||
    settings.workingHours.length > 0;

  const legalBottomLinks = PAYMENT_LEGAL_LINKS.map(({ slug }) => ({
    slug,
    href: resolveLegalPath(slug, legalPages),
    title: resolveLegalTitle(slug, legalPages, settings.paymentCompliance),
  })).filter((link) => link.title);

  return (
    <footer className="border-t border-border bg-gradient-to-b from-card to-muted/60 text-foreground pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
      <div className="container-custom py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12">
          <div className="lg:col-span-2 min-w-0">
            <Link to="/" className="inline-flex items-center max-w-full mb-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={settings.siteName}
                  className="h-14 lg:h-20 w-auto max-w-full lg:max-w-[320px] object-contain mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 contrast-[1.04] opacity-95 hover:opacity-100 transition-opacity"
                />
              ) : (
                <span className="text-lg font-bold text-foreground">{settings.siteName}</span>
              )}
            </Link>
            {settings.storefrontContent?.footerDescription && (
              <p className="text-foreground/75 mb-5 max-w-sm text-sm leading-relaxed font-medium">
                {settings.storefrontContent.footerDescription}
              </p>
            )}
            {hasSocialLinks && (
              <SocialLinks links={settings.socialLinks} variant="footer" />
            )}
          </div>

          {(nav?.quickLinksTitle || quickLinks.length > 0) && (
            <div>
              {nav?.quickLinksTitle && (
                <h3 className="font-bold text-xs uppercase tracking-[0.14em] text-foreground mb-3 md:mb-4">
                  {nav.quickLinksTitle}
                </h3>
              )}
              {quickLinks.length > 0 && (
                <ul className="space-y-1.5 lg:space-y-2">
                  {quickLinks.map((link) => (
                    <li key={`${link.href}-${link.label}`}>
                      <Link
                        to={link.href}
                        className="text-muted-foreground hover:text-primary transition-colors text-xs"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {(nav?.customerServiceTitle || serviceLinks.length > 0) && (
            <div>
              {nav?.customerServiceTitle && (
                <h3 className="font-bold text-xs uppercase tracking-[0.14em] text-foreground mb-3 md:mb-4">
                  {nav.customerServiceTitle}
                </h3>
              )}
              {serviceLinks.length > 0 && (
                <ul className="space-y-1.5 lg:space-y-2">
                  {serviceLinks.map((link) => (
                    <li key={`${link.href}-${link.label}`}>
                      <Link
                        to={link.href}
                        className="text-muted-foreground hover:text-primary transition-colors text-xs"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {(nav?.contactSectionTitle || hasContactData) && (
            <div>
              {nav?.contactSectionTitle && (
                <h3 className="font-bold text-xs uppercase tracking-[0.14em] text-foreground mb-3 md:mb-4">
                  {nav.contactSectionTitle}
                </h3>
              )}
              <ul className="space-y-2 lg:space-y-3 text-muted-foreground text-xs">
                {settings.address && (
                  <li>
                    {nav?.addressLabel && <p className="font-semibold text-foreground/90">{nav.addressLabel}</p>}
                    <p className="text-xs whitespace-pre-line">{settings.address}</p>
                  </li>
                )}
                {settings.phones.length > 0 && (
                  <li>
                    {nav?.phoneLabel && <p className="font-semibold text-foreground/90">{nav.phoneLabel}</p>}
                    {settings.phones.map((phone) => (
                      <p key={phone} className="text-xs">
                        <a
                          href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                          className="hover:text-primary transition-colors"
                        >
                          {phone}
                        </a>
                      </p>
                    ))}
                  </li>
                )}
                {settings.emails.length > 0 && (
                  <li>
                    {nav?.emailLabel && <p className="font-semibold text-foreground/90">{nav.emailLabel}</p>}
                    {settings.emails.map((email) => (
                      <p key={email} className="text-xs">
                        <a href={`mailto:${email}`} className="hover:text-primary transition-colors">
                          {email}
                        </a>
                      </p>
                    ))}
                  </li>
                )}
                {settings.workingHours.length > 0 && (
                  <li>
                    {nav?.workingHoursLabel && (
                      <p className="font-semibold text-foreground/90">{nav.workingHoursLabel}</p>
                    )}
                    {summarizeWorkingHours(settings.workingHours).map((hours) => {
                      const parts = hours.trim().split(/\s{2,}/);
                      if (parts.length === 2) {
                        return (
                          <p key={hours} className="text-xs flex justify-between gap-3 max-w-[220px]">
                            <span>{parts[0]}</span>
                            <span className="tabular-nums">{parts[1]}</span>
                          </p>
                        );
                      }
                      return (
                        <p key={hours} className="text-xs">
                          {hours}
                        </p>
                      );
                    })}
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        {legalBottomLinks.length > 0 && (
          <>
            <hr className="border-border my-5 md:my-6 lg:my-8" />
            <nav
              className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs md:text-sm text-muted-foreground mb-4 md:mb-6"
              aria-label="Yasal sayfalar"
            >
              {legalBottomLinks.map(({ slug, href, title }) => (
                <Link key={slug} to={href} className="hover:text-primary transition-colors">
                  {title}
                </Link>
              ))}
            </nav>
          </>
        )}

        <PaymentComplianceLogos
          compliance={settings.paymentCompliance}
          className="flex flex-wrap items-center justify-center gap-4 mb-4 md:mb-5"
          imgClassName="h-6 md:h-8 w-auto object-contain mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 opacity-85 hover:opacity-100 transition-opacity"
        />

        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-muted-foreground mb-4">
          <span className="text-primary font-bold">Sıfır Risk Güvencesi</span>
          <span className="opacity-40">•</span>
          <span>3D Secure &amp; iyzico</span>
          <span className="opacity-40">•</span>
          <span>14 Gün Koşulsuz İade</span>
        </div>

        {nav?.copyrightSuffix && (
          <p className="text-center text-muted-foreground text-xs md:text-sm">
            &copy; {currentYear} {settings.siteName.trim()}. {nav.copyrightSuffix}
          </p>
        )}
      </div>
    </footer>
  );
};

export default Footer;
