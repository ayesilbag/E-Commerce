import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import LegalContentModal from '@/components/LegalContentModal';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { getLegalPage, UI_CODE } from '@/services/site-settings.service';
import { resolveLegalPageContent } from '@/lib/legal-page-utils';
import { uiLabel, useAppPagesUi } from '@/hooks/useAppPagesUi';

const KVKK_SLUG = 'kisisel-verilerin-korunmasi' as const;

const CheckoutPaymentKvkkNotice = () => {
  const checkout = useAppPagesUi()?.checkout;
  const settings = useSiteSettings();
  const compliance = settings.paymentCompliance;
  const [open, setOpen] = useState(false);

  const prefix = uiLabel(checkout?.paymentKvkkNoticePrefix);
  const linkLabel = uiLabel(checkout?.paymentKvkkNoticeLinkLabel);
  const suffix = uiLabel(checkout?.paymentKvkkNoticeSuffix);

  const fallback = resolveLegalPageContent(KVKK_SLUG, compliance, compliance?.legalPages);

  const { data: apiData } = useQuery({
    queryKey: ['legal-page', UI_CODE, KVKK_SLUG],
    queryFn: () => getLegalPage(KVKK_SLUG),
    staleTime: 10 * 60 * 1000,
    enabled: open && Boolean(UI_CODE),
  });

  const modalTitle = apiData?.title?.trim() || fallback.title || linkLabel;
  const modalContent = apiData?.content?.trim() || fallback.content;

  if (!prefix && !linkLabel && !suffix) return null;

  return (
    <>
      <p className="text-xs text-center text-muted-foreground leading-relaxed px-1">
        {prefix && <span>{prefix} </span>}
        {linkLabel && (
          <button
            type="button"
            className="text-primary font-medium hover:underline"
            onClick={() => setOpen(true)}
          >
            {linkLabel}
          </button>
        )}
        {suffix && <span>{suffix}</span>}
      </p>

      <LegalContentModal
        open={open}
        onOpenChange={setOpen}
        title={modalTitle}
        html={modalContent}
      />
    </>
  );
};

export default CheckoutPaymentKvkkNotice;
