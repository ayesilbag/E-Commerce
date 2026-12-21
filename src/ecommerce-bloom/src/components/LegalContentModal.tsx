import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { enhanceLegalHtml, scrollToLegalSection } from '@/lib/legal-page-html';
import { uiLabel, useAppPagesUi } from '@/hooks/useAppPagesUi';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';

type LegalContentModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string | null;
  html?: string | null;
};

const LegalContentModal = ({
  open,
  onOpenChange,
  title,
  html,
}: LegalContentModalProps) => {
  const global = useAppPagesUi()?.global;
  const settings = useSiteSettings();
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const primaryPhone = settings.phones?.[0];
  const primaryEmail = settings.emails?.[0];

  const { html: content, toc } = useMemo(
    () =>
      html
        ? enhanceLegalHtml(html, { phone: primaryPhone, email: primaryEmail })
        : { html: '', toc: [] },
    [html, primaryPhone, primaryEmail],
  );

  useEffect(() => {
    if (!open) {
      setActiveSection(null);
      return;
    }

    const sections = document.querySelectorAll<HTMLElement>('.legal-modal-body .kvkk-section, .legal-modal-body h2[id]');
    if (sections.length > 0) {
      const firstId = sections[0].id || 'section-0';
      setActiveSection(firstId);
    }
  }, [open, content]);

  const sectionLinks = useMemo(() => {
    if (toc.length > 0) return toc;
    if (typeof DOMParser === 'undefined' || !html) return [];

    const doc = new DOMParser().parseFromString(html, 'text/html');
    return Array.from(doc.querySelectorAll('.kvkk-section[id], h2[id]')).map((el) => ({
      id: el.id,
      title: el.querySelector('h2')?.textContent?.trim() || el.textContent?.trim() || el.id,
    }));
  }, [html, toc]);

  const handleSectionClick = (id: string) => {
    setActiveSection(id);
    scrollToLegalSection(id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-[calc(100%-2rem)] max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold pr-8">
            {title || 'Kişisel Verilerin Korunması'}
          </DialogTitle>
        </DialogHeader>

        {sectionLinks.length > 1 && (
          <div className="px-5 py-3 border-b border-border bg-muted/40 shrink-0">
            <div className="flex flex-wrap gap-2">
              {sectionLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSectionClick(item.id)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    activeSection === item.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-muted-foreground border-border hover:border-primary/40'
                  }`}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="legal-modal-body overflow-y-auto px-5 py-4 flex-1">
          {content ? (
            <div
              className="legal-content prose prose-sm max-w-none dark:prose-invert text-foreground"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          ) : (
            <p className="text-sm text-muted-foreground">İçerik henüz eklenmemiş.</p>
          )}
        </div>

        <div className="px-5 py-3 border-t border-border shrink-0">
          <Button type="button" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
            {uiLabel(global?.closeLabel) || 'Kapat'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LegalContentModal;
