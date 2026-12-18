import type { ReactNode } from 'react';
import { SITE_SETTINGS_SECTIONS } from '../constants/site-settings-sections';

type Props = {
  id: string;
  title: string;
  description?: ReactNode;
  path?: string;
  children: ReactNode;
};

export default function SiteSettingsSection({ id, title, description, path, children }: Props) {
  const step = SITE_SETTINGS_SECTIONS.findIndex((s) => s.id === id) + 1;

  return (
    <section id={id} className="site-settings-section">
      <div className="site-settings-section-header">
        <div className="site-settings-section-heading">
          <span className="site-settings-section-step">{String(step).padStart(2, '0')}</span>
          <div>
            <h3 className="card-title">{title}</h3>
            {path && path !== '—' && <code className="site-settings-path">{path}</code>}
          </div>
        </div>
        {description && <div className="field-hint site-settings-section-desc">{description}</div>}
      </div>
      <div className="site-settings-section-body">{children}</div>
    </section>
  );
}
