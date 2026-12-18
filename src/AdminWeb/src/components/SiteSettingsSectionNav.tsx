import {
  SITE_SETTINGS_GROUPS,
  SITE_SETTINGS_SECTIONS,
  type SiteSettingsSectionId,
} from '../constants/site-settings-sections';

type Props = {
  activeSection: SiteSettingsSectionId;
  onSectionChange: (id: SiteSettingsSectionId) => void;
};

export default function SiteSettingsSectionNav({ activeSection, onSectionChange }: Props) {
  const sectionById = Object.fromEntries(SITE_SETTINGS_SECTIONS.map((s) => [s.id, s]));

  return (
    <nav className="site-settings-nav" aria-label="Site ayarları bölümleri">
      {SITE_SETTINGS_GROUPS.map((group) => (
        <div key={group.id} className="site-settings-nav-group">
          <p className="site-settings-nav-title">{group.label}</p>
          <ul className="site-settings-nav-list" role="tablist">
            {group.sections.map((sectionId) => {
              const section = sectionById[sectionId];
              const isActive = activeSection === sectionId;
              const step = SITE_SETTINGS_SECTIONS.findIndex((s) => s.id === sectionId) + 1;

              return (
                <li key={sectionId} role="presentation">
                  <button
                    type="button"
                    role="tab"
                    id={`tab-${sectionId}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${sectionId}`}
                    className={`site-settings-nav-link${isActive ? ' active' : ''}`}
                    onClick={() => onSectionChange(sectionId)}
                  >
                    <span className="site-settings-nav-step">{String(step).padStart(2, '0')}</span>
                    <span className="site-settings-nav-text">
                      <span className="site-settings-nav-label">{section.label}</span>
                      <span className="site-settings-nav-desc">{section.shortDesc}</span>
                    </span>
                    {section.path !== '—' && (
                      <code className="site-settings-nav-path">{section.path}</code>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
