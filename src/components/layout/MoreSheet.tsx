import React, { useEffect } from 'react';
import { ChevronRight, Download, Search, X } from 'lucide-react';
import type { NavSectionId } from './AppShell';

export interface MoreSheetItem {
  id: NavSectionId;
  label: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface MoreSheetProps {
  open: boolean;
  activeSection: NavSectionId;
  activeProjectName: string;
  items: MoreSheetItem[];
  showInstallButton: boolean;
  installButtonLabel: string;
  onInstallClick: () => void;
  onOpenSearch: () => void;
  onSelect: (id: NavSectionId) => void;
  onClose: () => void;
}

export function MoreSheet({
  open,
  activeSection,
  activeProjectName,
  items,
  showInstallButton,
  installButtonLabel,
  onInstallClick,
  onOpenSearch,
  onSelect,
  onClose,
}: MoreSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="more-sheet-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/45 lg:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-2xl bg-[var(--bg)] border-t border-slate-200 dark:border-slate-800 px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+18px)] max-h-[85dvh] overflow-y-auto shadow-2xl space-y-4"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="more-sheet-title" className="text-base font-bold text-slate-900 dark:text-white">
              Modules & Outils
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[260px]">
              Projet actif : {activeProjectName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panneau"
            className="press min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSearch();
          }}
          className="press w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <Search className="w-4 h-4 text-[#0066CC] dark:text-sky-400 shrink-0" />
          <span>Rechercher un outil, fluide ou formule…</span>
        </button>

        <div className="group-list">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onClose();
                }}
                className={`press w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sky-50/90 dark:bg-sky-950/60 text-[#0066CC] dark:text-sky-300'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 text-[#0066CC] dark:text-sky-400 shrink-0" />
                  <span className="text-[15px] font-medium truncate">{item.label}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>

        {showInstallButton && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onInstallClick();
            }}
            className="press w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{installButtonLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
