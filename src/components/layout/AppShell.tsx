import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Calculator,
  ClipboardList,
  Compass,
  Database,
  Download,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  GraduationCap,
  Mail,
  MessageSquareText,
  Network,
  Search,
  Settings,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/useOfflineAndPwa';
import { MoreSheet, MoreSheetItem } from './MoreSheet';
import { TabBar } from './TabBar';

export type NavSectionId =
  | 'dashboard'
  | 'datasets'
  | 'pumps'
  | 'networks'
  | 'calculator'
  | 'lab'
  | 'library'
  | 'tp'
  | 'history'
  | 'exercises'
  | 'assistant'
  | 'settings';

export interface ToastNotice {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
  onUndo?: () => void;
}

interface AppShellProps {
  activeSection: NavSectionId;
  activeProjectName: string;
  onNavigate: (section: NavSectionId) => void;
  onOpenCommandPalette: () => void;
  toast: ToastNotice | null;
  onDismissToast: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Ingénierie & Données',
    items: [
      { id: 'dashboard', label: 'Vue d’ensemble', icon: Compass },
      { id: 'datasets', label: 'Données CSV/XLSX', icon: Database },
      { id: 'pumps', label: 'Pompes & Machines', icon: Gauge },
      { id: 'networks', label: 'Réseaux de conduites', icon: Network },
      { id: 'calculator', label: 'Calculs SI', icon: Calculator },
      { id: 'tp', label: 'Rapports techniques', icon: FileSpreadsheet },
      { id: 'history', label: 'Projets & Historique', icon: FolderKanban },
    ],
  },
  {
    title: 'Référence & Apprentissage',
    items: [
      { id: 'library', label: 'Bibliothèque', icon: BookOpen },
      { id: 'lab', label: 'Écoulement 1D', icon: Activity },
      { id: 'exercises', label: 'Exercices', icon: GraduationCap },
    ],
  },
  {
    title: 'Assistance & Espace',
    items: [
      { id: 'assistant', label: 'Assistant IA', icon: MessageSquareText },
      { id: 'settings', label: 'Paramètres', icon: Settings },
    ],
  },
];

const MORE_SHEET_ITEMS: MoreSheetItem[] = [
  { id: 'datasets', label: 'Données CSV/XLSX', icon: Database },
  { id: 'networks', label: 'Réseaux de conduites', icon: Network },
  { id: 'lab', label: 'Écoulement 1D & Moody', icon: Activity },
  { id: 'library', label: 'Bibliothèque', icon: BookOpen },
  { id: 'tp', label: 'Rapports techniques', icon: FileSpreadsheet },
  { id: 'history', label: 'Projets & Historique', icon: FolderKanban },
  { id: 'assistant', label: 'Assistant IA', icon: MessageSquareText },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

const SECTION_LABELS: Record<NavSectionId, string> = {
  dashboard: 'Aujourd’hui',
  datasets: 'Données',
  pumps: 'Pompes',
  networks: 'Réseaux',
  calculator: 'Calculs',
  lab: 'Écoulement 1D',
  library: 'Bibliothèque',
  tp: 'Rapports',
  history: 'Projets',
  exercises: 'Apprendre',
  assistant: 'Assistant IA',
  settings: 'Paramètres',
};

export function AppShell({
  activeSection,
  activeProjectName,
  onNavigate,
  onOpenCommandPalette,
  toast,
  onDismissToast,
  children,
}: AppShellProps) {
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (!showIosGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIosGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIosGuide]);

  const handleSelect = (id: NavSectionId) => {
    onNavigate(id);
    setMoreSheetOpen(false);
  };

  const canShowInstall = !isInstalled && (isInstallable || isIOS);
  const installLabel = isInstallable ? 'Installer hors ligne' : 'Installer sur iOS';
  const handleInstallAction = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIosGuide(true);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--label)]">
      {/* Sticky Translucent Top Bar */}
      <header className="glass no-print sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="press font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0066CC] cursor-pointer"
            >
              FLUIDLAB
            </button>
            <span className="lg:hidden text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              {SECTION_LABELS[activeSection]}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
            <span className="font-medium text-slate-800 dark:text-slate-100">
              {SECTION_LABELS[activeSection]}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleSelect('history')}
              className="truncate max-w-[260px] hover:text-[#0066CC] dark:hover:text-sky-400 cursor-pointer"
            >
              {activeProjectName}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Recherche rapide"
              className="press min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Search className="w-4 h-4 text-[#0066CC] dark:text-sky-400 shrink-0" />
              <span className="hidden sm:inline">Rechercher</span>
              <kbd className="hidden md:inline font-mono text-[10px] text-slate-500 dark:text-slate-400">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('assistant')}
              className={`press min-h-[40px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'assistant'
                  ? 'bg-[#004C99] text-white'
                  : 'bg-[#0066CC] hover:bg-[#0052A3] text-white'
              }`}
            >
              Assistant IA
            </button>
          </div>
        </div>
      </header>

      {/* Floating Fixed Toast Capsule with Reversible Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`glass no-print fixed inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
            toast.type === 'error'
              ? 'border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : 'border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
          }`}
        >
          <span className="flex-1 text-sm font-medium">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismissToast();
              }}
              className="press min-h-[36px] px-2.5 text-sm font-semibold text-[#0066CC] dark:text-sky-400 cursor-pointer shrink-0"
            >
              Annuler
            </button>
          )}
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Fermer la notification"
            className="press min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Workspace Shell */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <aside className="no-print hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white/75 dark:bg-slate-900/60 py-5 px-3">
          <nav aria-label="Espaces FLUIDLAB" className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-3 pb-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`press w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-950/60 text-[#0066CC] dark:text-sky-300'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="mt-auto pt-5 px-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <button
              type="button"
              onClick={() => handleSelect('history')}
              className="press w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 cursor-pointer"
            >
              <div className="text-[11px] text-slate-600 dark:text-slate-400">Projet actif</div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeProjectName}
              </div>
            </button>

            <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <ClipboardList className="w-4 h-4 shrink-0 mt-0.5 text-slate-500 dark:text-slate-400" />
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {isOnline ? 'Calculs hors connexion prêts' : 'Mode hors ligne actif'}
                </p>
                <p>Calculs, pompes, courbes et PDF disponibles sans réseau.</p>
              </div>
            </div>

            {canShowInstall && (
              <button
                type="button"
                onClick={handleInstallAction}
                className="press w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-[#0066CC] dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{installLabel}</span>
              </button>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-[calc(49px+env(safe-area-inset-bottom)+24px)] lg:pb-8 print-container">
          {children}
        </main>
      </div>

      <footer className="no-print border-t border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 py-4 px-6 pb-[calc(49px+env(safe-area-inset-bottom)+16px)] lg:pb-4">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-100">FLUIDLAB</span>
            <span>Logiciel scientifique de mécanique des fluides et machines hydrauliques</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Responsable projet : Bienvenu Kalenga</span>
            <a
              href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
              className="inline-flex items-center gap-1.5 font-medium text-[#0066CC] dark:text-sky-400 hover:underline"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>bienvenukalenga07@gmail.com</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom TabBar + MoreSheet */}
      <TabBar
        activeSection={activeSection}
        moreOpen={moreSheetOpen}
        onNavigate={handleSelect}
        onOpenMore={() => setMoreSheetOpen(true)}
      />

      <MoreSheet
        open={moreSheetOpen}
        activeSection={activeSection}
        activeProjectName={activeProjectName}
        items={MORE_SHEET_ITEMS}
        showInstallButton={canShowInstall}
        installButtonLabel={installLabel}
        onInstallClick={handleInstallAction}
        onOpenSearch={onOpenCommandPalette}
        onSelect={handleSelect}
        onClose={() => setMoreSheetOpen(false)}
      />

      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-[calc(49px+env(safe-area-inset-bottom)+10px)] lg:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/95 px-3 py-2 text-xs font-medium text-amber-950 dark:text-amber-200 shadow-sm"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Hors ligne — Calculateurs et données locales opérationnels</span>
        </div>
      )}

      {showIosGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-guide-title"
          onClick={() => setShowIosGuide(false)}
          className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-sm shadow-2xl"
          >
            <h3 id="ios-install-guide-title" className="text-base font-semibold text-slate-900 dark:text-white">
              Installer FLUIDLAB sur iPhone / iPad
            </h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              1. Touchez le bouton <strong>Partager</strong> dans Safari.
              <br />
              2. Sélectionnez <strong>Sur l’écran d’accueil</strong> pour accéder aux calculateurs hors ligne et préserver vos données locales.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="press w-full min-h-[44px] py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
