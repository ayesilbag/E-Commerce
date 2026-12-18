import { UI_CODE } from '@/services/site-settings.service';

const REMEMBER_EMAIL_KEY = UI_CODE ? `remembered-email-${UI_CODE}` : 'remembered-email';
const LEGACY_REMEMBER_EMAIL_KEY = 'rememberEmail';

export function getRememberedEmail(): string {
  try {
    return localStorage.getItem(REMEMBER_EMAIL_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setRememberedEmail(email: string): void {
  try {
    localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
  } catch {
    // ignore quota / private mode
  }
}

export function clearRememberedEmail(): void {
  try {
    localStorage.removeItem(REMEMBER_EMAIL_KEY);
    localStorage.removeItem(LEGACY_REMEMBER_EMAIL_KEY);
  } catch {
    // ignore
  }
}

/** Eski anahtar adından yeni site-bazlı anahtara taşır. */
export function migrateLegacyRememberEmail(): void {
  try {
    if (localStorage.getItem(REMEMBER_EMAIL_KEY)) return;

    const legacy = localStorage.getItem(LEGACY_REMEMBER_EMAIL_KEY)?.trim();
    if (!legacy) return;

    localStorage.setItem(REMEMBER_EMAIL_KEY, legacy);
    localStorage.removeItem(LEGACY_REMEMBER_EMAIL_KEY);
  } catch {
    // ignore
  }
}
