export type LegalTocItem = {
  id: string;
  title: string;
};

export type LegalContactOverrides = {
  phone?: string | null;
  email?: string | null;
};

function applyContactOverrides(html: string, contact?: LegalContactOverrides): string {
  if (!contact) return html;
  let result = html;
  const phone = contact.phone?.trim();
  const email = contact.email?.trim();

  if (phone) {
    result = result.replace(/\+?90\s*\(850\)\s*000\s*00\s*00/g, phone);
  }
  if (email) {
    result = result.replace(/destek@bizdenalbizdensat\.com/gi, email);
  }
  return result;
}

export function enhanceLegalHtml(
  html: string,
  contact?: LegalContactOverrides,
): { html: string; toc: LegalTocItem[] } {
  const hydratedHtml = applyContactOverrides(html, contact);

  if (typeof DOMParser === 'undefined') {
    return { html: hydratedHtml, toc: [] };
  }

  const doc = new DOMParser().parseFromString(hydratedHtml, 'text/html');
  const toc: LegalTocItem[] = [];

  doc.querySelectorAll('h2').forEach((heading, index) => {
    const title = heading.textContent?.trim();
    if (!title) return;

    const id = heading.id || `bolum-${index + 1}`;
    heading.id = id;
    toc.push({ id, title });
  });

  return { html: doc.body.innerHTML, toc };
}

export function scrollToLegalSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
