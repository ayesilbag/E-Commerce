import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { uiLabel, useAppPagesUi } from '@/hooks/useAppPagesUi';
import {
  ALL_COOKIE_PREFERENCES,
  DEFAULT_COOKIE_PREFERENCES,
  getCookieConsent,
  saveCookieConsent,
  subscribeCookieConsent,
  type CookieConsentRecord,
  type CookiePreferences,
} from '@/lib/cookie-consent';
import { preventAutoFocusScroll, restoreScrollAfterFocus } from '@/lib/focus-utils';

const linkClass =
  'cursor-pointer font-medium text-primary underline underline-offset-2 hover:text-primary/80';

const primaryButtonClass =
  'bg-purple-gradient text-primary-foreground hover:opacity-90 shadow-sm border-0';

const outlinePrimaryButtonClass =
  'border-primary text-primary hover:bg-primary hover:text-primary-foreground';

const FALLBACK = {
  title: 'Çerezleri kullanıyoruz',
  acceptAll: 'Tümünü Kabul Et',
  accept: 'Kabul Et',
  manage: 'Çerezleri Yönet',
  reject: 'Reddet',
  policyLink: 'Çerez Politikası',
  settingsTitle: 'Çerez Ayarları',
  settingsDescription:
    'Hangi çerez kategorilerinin kullanılacağını seçin. Zorunlu çerezler site işlevselliği için gereklidir ve kapatılamaz.',
  necessaryLabel: 'Zorunlu Çerezler',
  necessaryDescription: 'Oturum, sepet ve güvenlik için gerekli temel çerezler.',
  analyticsLabel: 'Analitik Çerezler',
  analyticsDescription: 'Site kullanımını anlamamıza ve deneyimi iyileştirmemize yardımcı olur.',
  marketingLabel: 'Pazarlama Çerezleri',
  marketingDescription: 'Kişiselleştirilmiş kampanya ve reklam içerikleri sunar.',
  save: 'Tercihleri Kaydet',
  reopenAria: 'Çerez tercihlerini yönet',
};

function CookieCategoryRow({
  title,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-primary/15 bg-primary/5 p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
    </div>
  );
}

const CookieConsentBanner = () => {
  const global = useAppPagesUi()?.global;
  const [consent, setConsent] = useState<CookieConsentRecord | null>(() => getCookieConsent());
  const [showSettings, setShowSettings] = useState(false);
  const [draft, setDraft] = useState<CookiePreferences>(DEFAULT_COOKIE_PREFERENCES);

  const title = uiLabel(global?.cookieConsentTitle) ?? FALLBACK.title;
  const acceptAllLabel =
    uiLabel(global?.cookieConsentAcceptAllLabel) ??
    uiLabel(global?.cookieConsentAcceptLabel) ??
    FALLBACK.acceptAll;
  const manageLabel = uiLabel(global?.cookieConsentManageLabel) ?? FALLBACK.manage;
  const rejectLabel = uiLabel(global?.cookieConsentRejectLabel) ?? FALLBACK.reject;
  const policyLinkLabel = uiLabel(global?.cookieConsentPolicyLink) ?? FALLBACK.policyLink;
  const settingsTitle = uiLabel(global?.cookieConsentSettingsTitle) ?? FALLBACK.settingsTitle;
  const settingsDescription =
    uiLabel(global?.cookieConsentSettingsDescription) ?? FALLBACK.settingsDescription;
  const saveLabel = uiLabel(global?.cookieConsentSaveLabel) ?? FALLBACK.save;

  const showBanner = !consent?.decided;

  useEffect(() => subscribeCookieConsent(setConsent), []);

  const openSettings = useCallback((preferences?: CookiePreferences) => {
    setDraft(preferences ?? consent?.preferences ?? DEFAULT_COOKIE_PREFERENCES);
    setShowSettings(true);
  }, [consent?.preferences]);

  const applyPreferences = useCallback((preferences: CookiePreferences) => {
    setConsent(saveCookieConsent(preferences));
    setShowSettings(false);
  }, []);

  const handleAcceptAll = () => applyPreferences(ALL_COOKIE_PREFERENCES);
  const handleReject = () => applyPreferences(DEFAULT_COOKIE_PREFERENCES);
  const handleSave = () => applyPreferences(draft);

  return (
    <>
      {showBanner && (
        <div
          role="dialog"
          aria-labelledby="cookie-consent-title"
          aria-describedby="cookie-consent-description"
          className="fixed bottom-4 right-4 z-[60] w-[min(100vw-2rem,26rem)] rounded-xl border border-primary/25 bg-card p-5 shadow-2xl ring-1 ring-primary/10 max-lg:bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] max-lg:left-4 max-lg:right-4 max-lg:w-auto lg:bottom-4 lg:right-4"
        >
          <h2 id="cookie-consent-title" className="text-base font-semibold text-foreground">
            {title}
          </h2>

          <p id="cookie-consent-description" className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Alışveriş deneyiminizi iyileştirmek için çerez kullanıyoruz.{' '}
            <button type="button" onClick={handleReject} className={linkClass}>
              {rejectLabel}
            </button>{' '}
            tıkladığınızda deneyiminiz daha az kişiselleştirilmiş olacaktır.{' '}
            <button type="button" onClick={() => openSettings()} className={linkClass}>
              {settingsTitle}
            </button>{' '}
            bölümünden tercihlerinizi istediğiniz zaman değiştirebilir; ayrıntılar için{' '}
            <Link to="/privacy" className={linkClass}>
              {policyLinkLabel}
            </Link>{' '}
            sayfamıza bakabilirsiniz.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" size="sm" className={primaryButtonClass} onClick={handleAcceptAll}>
              {acceptAllLabel}
            </Button>
            <button
              type="button"
              onClick={() => openSettings()}
              className={`${linkClass} text-sm`}
            >
              {manageLabel}
            </button>
          </div>
        </div>
      )}

      {!showBanner && (
        <button
          type="button"
          onClick={() => openSettings()}
          aria-label={FALLBACK.reopenAria}
          onFocus={restoreScrollAfterFocus}
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] left-3 lg:bottom-6 lg:left-6 z-[55] flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-opacity hover:opacity-90"
        >
          <Cookie className="h-4 w-4" aria-hidden />
        </button>
      )}

      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-md" onCloseAutoFocus={preventAutoFocusScroll}>
          <DialogHeader>
            <DialogTitle>{settingsTitle}</DialogTitle>
            <DialogDescription>{settingsDescription}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <CookieCategoryRow
              title={uiLabel(global?.cookieConsentNecessaryLabel) ?? FALLBACK.necessaryLabel}
              description={
                uiLabel(global?.cookieConsentNecessaryDescription) ?? FALLBACK.necessaryDescription
              }
              checked
              disabled
            />
            <CookieCategoryRow
              title={uiLabel(global?.cookieConsentAnalyticsLabel) ?? FALLBACK.analyticsLabel}
              description={
                uiLabel(global?.cookieConsentAnalyticsDescription) ?? FALLBACK.analyticsDescription
              }
              checked={draft.analytics}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, analytics: checked }))
              }
            />
            <CookieCategoryRow
              title={uiLabel(global?.cookieConsentMarketingLabel) ?? FALLBACK.marketingLabel}
              description={
                uiLabel(global?.cookieConsentMarketingDescription) ?? FALLBACK.marketingDescription
              }
              checked={draft.marketing}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, marketing: checked }))
              }
            />
          </div>

          <p className="text-xs text-muted-foreground">
            <Link to="/privacy" className={linkClass}>
              {policyLinkLabel}
            </Link>
          </p>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className={outlinePrimaryButtonClass}
              onClick={handleReject}
            >
              {rejectLabel}
            </Button>
            <Button type="button" className={primaryButtonClass} onClick={handleAcceptAll}>
              {acceptAllLabel}
            </Button>
            <Button type="button" className={primaryButtonClass} onClick={handleSave}>
              {saveLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CookieConsentBanner;
