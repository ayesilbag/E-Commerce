export type LegalTocItem = {
  id: string;
  title: string;
};

export type LegalContactOverrides = {
  phone?: string | null;
  email?: string | null;
};

const OFFICIAL_COMPANY_NAME =
  'Altıneller Tedarik Hırdavat Elektrik Elektronik İletişim Sanayi ve Ticaret Ltd. Şti.';
const OFFICIAL_COMPANY_ADDRESS =
  'Karabağlar Mahallesi 5760 Sokak No:22/A Karabağlar / İZMİR';
const OFFICIAL_TAX_INFO = 'Gaziemir V.D. — 0620026846';

function applyContactOverrides(html: string, contact?: LegalContactOverrides): string {
  let result = html;
  const phone = contact?.phone?.trim();
  const email = contact?.email?.trim();

  if (phone) {
    result = result.replace(/\+?90\s*\(850\)\s*000\s*00\s*00/g, phone);
  }
  if (email) {
    result = result.replace(/destek@bizdenalbizdensat\.com/gi, email);
  }

  // Mesafeli Satış Sözleşmesi — Satıcı bloğu
  result = result.replace(
    /Unvan:\s*Bizden Al Bizden Sat/gi,
    `Ticari Unvan: ${OFFICIAL_COMPANY_NAME} (Bizden Al Bizden Sat)<br />Adres: ${OFFICIAL_COMPANY_ADDRESS}<br />Vergi Dairesi / Vergi No: ${OFFICIAL_TAX_INFO}`,
  );

  // Ön Bilgilendirme Formu — Satıcının Kimliği
  result = result.replace(
    /<strong>Ticari unvan:<\/strong>\s*Bizden Al Bizden Sat/gi,
    `<strong>Ticari unvan:</strong> ${OFFICIAL_COMPANY_NAME} (Bizden Al Bizden Sat)<br /><strong>Adres:</strong> ${OFFICIAL_COMPANY_ADDRESS}`,
  );
  result = result.replace(
    /\(Şirket sicil bilgileri fatura üzerinde yer alır\.?\)/gi,
    OFFICIAL_TAX_INFO,
  );

  // Gizlilik & KVKK — Veri Sorumlusu
  result = result.replace(
    /<strong>Bizden Al Bizden Sat<\/strong>\s*\(bizdenalbizdensat\.com\)/gi,
    `<strong>${OFFICIAL_COMPANY_NAME}</strong> (bizdenalbizdensat.com — ${OFFICIAL_COMPANY_ADDRESS}, ${OFFICIAL_TAX_INFO})`,
  );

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
