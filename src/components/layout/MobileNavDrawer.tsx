import React, { useState } from 'react';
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

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu FLUIDLAB"
      onClick={onClose}
      className="no-print lg:hidden fixed inset-0 z-50 flex bg-black/65 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-80 max-w-[86vw] h-full flex flex-col border-r border-white/10 bg-[#0B1120] text-slate-100 shadow-2xl overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="px-4 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/file_000000009f9c8211b9d9456486457061_36f55972.png`}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-[9px] object-cover ring-1 ring-white/15 shrink-0"
            />
            <span>
              Fluid<span className="text-orange-400">Lab</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="press min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Menu mobile FLUIDLAB" className="p-3 space-y-2 flex-1">
          <button
            type="button"
            onClick={() => onSelect('dashboard')}
            aria-current={activeSection === 'dashboard' ? 'page' : undefined}
            className={`press w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
              activeSection === 'dashboard'
                ? 'bg-cyan-400/15 text-cyan-300'
                : 'text-slate-200 hover:bg-white/6'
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
                className="rounded-[16px] border border-white/8 bg-white/[0.02] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setMobileGroupOpen(expanded ? '' : domain.id)}
                  aria-expanded={expanded}
                  className="w-full min-h-[44px] px-3 py-2 flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  <span>{domain.label}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      expanded ? 'rotate-180 text-cyan-400' : 'opacity-70'
                    }`}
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
                          className={`press w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-[8px] transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-cyan-400/15 text-cyan-300'
                              : 'text-slate-300 hover:bg-white/6 hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelect('history')}
            className="press w-full min-h-[44px] text-left p-2.5 rounded-xl border border-white/10 bg-white/5 hover:border-cyan-400/40 cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">{t.shell.activeProject}</div>
            <div className="text-xs font-semibold text-white truncate">{activeProjectName}</div>
          </button>
          {canShowInstall && (
            <button
              type="button"
              onClick={onInstallAction}
              className="press w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{installLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
