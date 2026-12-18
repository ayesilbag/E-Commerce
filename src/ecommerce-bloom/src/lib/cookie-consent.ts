import { UI_CODE } from '@/services/site-settings.service';

export type CookieCategory = 'necessary' | 'analytics' | 'marketing';

export interface CookiePreferences {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
}

export interface CookieConsentRecord {
  version: 1;
  decided: boolean;
  preferences: CookiePreferences;
  decidedAt: string;
}

const CONSENT_VERSION = 1 as const;
const CONSENT_STORAGE_KEY = UI_CODE ? `cookie-consent-${UI_CODE}` : 'cookie-consent';
const CONSENT_CHANGE_EVENT = 'cookie-consent-change';

export const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  necessary: true,
  analytics: false,
  marketing: false,
};

export const ALL_COOKIE_PREFERENCES: CookiePreferences = {
  necessary: true,
  analytics: true,
  marketing: true,
};

function parseConsent(raw: string | null): CookieConsentRecord | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentRecord>;
    if (parsed.version !== CONSENT_VERSION || !parsed.preferences) return null;

    return {
      version: CONSENT_VERSION,
      decided: Boolean(parsed.decided),
      decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : new Date().toISOString(),
      preferences: {
        necessary: true,
        analytics: Boolean(parsed.preferences.analytics),
        marketing: Boolean(parsed.preferences.marketing),
      },
    };
  } catch {
    return null;
  }
}

export function getCookieConsent(): CookieConsentRecord | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveCookieConsent(preferences: CookiePreferences): CookieConsentRecord {
  const record: CookieConsentRecord = {
    version: CONSENT_VERSION,
    decided: true,
    preferences: {
      necessary: true,
      analytics: preferences.analytics,
      marketing: preferences.marketing,
    },
    decidedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: record }));
  } catch {
    // ignore quota / private mode
  }

  return record;
}

export function hasCookieConsent(category: CookieCategory): boolean {
  if (category === 'necessary') return true;

  const consent = getCookieConsent();
  if (!consent?.decided) return false;

  return consent.preferences[category];
}

export function subscribeCookieConsent(listener: (record: CookieConsentRecord | null) => void): () => void {
  const handleChange = (event: Event) => {
    const custom = event as CustomEvent<CookieConsentRecord>;
    listener(custom.detail ?? getCookieConsent());
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== CONSENT_STORAGE_KEY) return;
    listener(getCookieConsent());
  };

  window.addEventListener(CONSENT_CHANGE_EVENT, handleChange);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, handleChange);
    window.removeEventListener('storage', handleStorage);
  };
}
