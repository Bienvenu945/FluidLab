import { useEffect, useState } from 'react';
import { ChevronDown, Compass, Download, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { NavSectionId } from './AppShell';
import type { DropdownNavItem } from './NavDropdownMenu';

export interface MobileNavDomain {
  id: string;
  label: string;
  items: DropdownNavItem[];
}

interface MobileNavDrawerProps {
  open: boolean;
  domains: MobileNavDomain[];
  activeSection: NavSectionId;
  activeProjectName: string;
  canShowInstall: boolean;
  installLabel: string;
  onInstallAction: () => void;
  onSelect: (section: NavSectionId) => void;
  onClose: () => void;
}

export function MobileNavDrawer({
  open,
  domains,
  activeSection,
  activeProjectName,
  canShowInstall,
  installLabel,
  onInstallAction,
  onSelect,
  onClose,
}: MobileNavDrawerProps) {
  const t = useI18n();
  const [mobileGroupOpen, setMobileGroupOpen] = useState<string>('machines');

  useEffect(() => {
    if (!open) return;
    const activeDomain = domains.find((domain) =>
      domain.items.some((item) => item.id === activeSection)
    );
    setMobileGroupOpen(activeDomain?.id ?? 'machines');
  }, [open, activeSection, domains]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fluidlab-mobile-nav-title"
      onClick={onClose}
      className="no-print lg:hidden fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-80 max-w-[86vw] h-full flex flex-col border-r border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] shadow-2xl overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="px-4 h-16 flex items-center justify-between border-b border-[var(--separator)] shrink-0">
          <div className="inline-flex min-w-0 items-center gap-2.5 font-display text-base font-bold tracking-tight text-[var(--label)]">
            <img
              src={`${import.meta.env.BASE_URL}assets/brand/logo.webp`}
              alt=""
              aria-hidden="true"
              className="w-8 h-8 rounded-[9px] object-cover ring-1 ring-[var(--separator)] shrink-0"
            />
            <h2 id="fluidlab-mobile-nav-title" className="truncate">FLUIDLAB</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.locale === 'en' ? 'Close navigation' : 'Fermer le menu'}
            className="press min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--label-2)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label={t.locale === 'en' ? 'FLUIDLAB mobile navigation' : 'Menu mobile FLUIDLAB'} className="p-3 space-y-2 flex-1">
          <button
            type="button"
            onClick={() => onSelect('dashboard')}
            aria-current={activeSection === 'dashboard' ? 'page' : undefined}
            className={`press w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
              activeSection === 'dashboard'
                ? 'bg-[var(--surface-2)] text-[var(--tint)]'
                : 'text-[var(--label)] hover:bg-[var(--surface-2)]'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.sections.dashboard}</span>
          </button>

          {domains.map((domain) => {
            const expanded = mobileGroupOpen === domain.id;
            return (
              <div
                key={domain.id}
                className="rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)]/60 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setMobileGroupOpen(expanded ? '' : domain.id)}
                  aria-expanded={expanded}
                  className="w-full min-h-[44px] px-3 py-2 flex items-center justify-between gap-3 text-xs font-semibold text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer"
                >
                  <span className="min-w-0 text-left">{domain.label}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      expanded ? 'rotate-180 text-[var(--tint)]' : 'opacity-70'
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {expanded && (
                  <div className="px-2 pb-2 space-y-1">
                    {domain.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelect(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`press w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--surface)] text-[var(--tint)]'
                              : 'text-[var(--label)] hover:bg-[var(--surface)]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 truncate text-left">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--separator)] space-y-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelect('history')}
            className="press w-full min-h-[44px] text-left p-2.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] cursor-pointer"
          >
            <div className="text-xs text-[var(--label-2)]">{t.shell.activeProject}</div>
            <div className="text-xs font-semibold text-[var(--label)] truncate">{activeProjectName}</div>
          </button>
          {canShowInstall && (
            <button
              type="button"
              onClick={onInstallAction}
              className="press w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--tint)]/40 bg-[var(--surface-2)] text-[var(--tint)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{installLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
