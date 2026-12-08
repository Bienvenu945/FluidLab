import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Calculator,
  ClipboardList,
  Compass,
  Database,
  Download,
  Fan,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  GraduationCap,
  HelpCircle,
  Mail,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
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
  | 'turbines'
  | 'networks'
  | 'calculator'
  | 'lab'
  | 'library'
  | 'tp'
  | 'history'
  | 'exercises'
  | 'help'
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
      { id: 'turbines', label: 'Turbines hydrauliques', icon: Fan },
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
      { id: 'lab', label: 'Laboratoire 3D & Moody', icon: Activity },
      { id: 'exercises', label: 'Exercices', icon: GraduationCap },
    ],
  },
  {
    title: 'Aide & Espace',
    items: [
      { id: 'help', label: 'Aide & Tutoriel', icon: HelpCircle },
      { id: 'settings', label: 'Paramètres', icon: Settings },
    ],
  },
];

const MORE_SHEET_ITEMS: MoreSheetItem[] = [
  { id: 'turbines', label: 'Turbines hydrauliques', icon: Fan },
  { id: 'datasets', label: 'Données CSV/XLSX', icon: Database },
  { id: 'networks', label: 'Réseaux de conduites', icon: Network },
  { id: 'lab', label: 'Laboratoire 3D & Moody', icon: Activity },
  { id: 'library', label: 'Bibliothèque', icon: BookOpen },
  { id: 'tp', label: 'Rapports techniques', icon: FileSpreadsheet },
  { id: 'history', label: 'Projets & Historique', icon: FolderKanban },
  { id: 'help', label: 'Aide & Tutoriel', icon: HelpCircle },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

const SECTION_LABELS: Record<NavSectionId, string> = {
  dashboard: 'Aujourd’hui',
  datasets: 'Données',
  pumps: 'Pompes',
  turbines: 'Turbines',
  networks: 'Réseaux',
  calculator: 'Calculs',
  lab: 'Labo 3D & Moody',
  library: 'Bibliothèque',
  tp: 'Rapports',
  history: 'Projets',
  exercises: 'Apprendre',
  help: 'Aide & Tutoriel',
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (!showIosGuide && !drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIosGuide(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIosGuide, drawerOpen]);

  const handleSelect = (id: NavSectionId) => {
    onNavigate(id);
    setMoreSheetOpen(false);
    setDrawerOpen(false);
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
    <div className="min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--label)] overflow-x-hidden">
      {/* Surface 1/2 with backdrop-filter: Sticky Translucent Top Header */}
      <header className="glass no-print sticky top-0 z-30 border-b border-[var(--separator)] pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu latéral"
              aria-expanded={drawerOpen}
              className="lg:hidden press min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              aria-label={desktopSidebarOpen ? 'Replier la barre latérale' : 'Déplier la barre latérale'}
              className="hidden lg:inline-flex press min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer shrink-0"
            >
              {desktopSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="press min-h-[44px] inline-flex items-center font-display text-lg font-bold tracking-tight text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              FLUIDLAB
            </button>
            <span className="lg:hidden text-sm font-medium text-[var(--label-2)] truncate">
              {SECTION_LABELS[activeSection]}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-sm text-[var(--label-2)] min-w-0">
            <span className="font-medium text-[var(--label)] whitespace-nowrap">
              {SECTION_LABELS[activeSection]}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleSelect('history')}
              className="press truncate max-w-[260px] hover:text-[var(--tint)] cursor-pointer"
            >
              {activeProjectName}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Recherche rapide"
              className="press min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-xs font-medium text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 text-[var(--tint)] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Rechercher</span>
              <kbd className="hidden md:inline font-mono text-[11px] text-[var(--label-2)]">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('help')}
              className={`press min-h-[44px] inline-flex items-center gap-1.5 px-3.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'help'
                  ? 'bg-[#004C99] text-white dark:bg-[#2DA8C0] dark:text-slate-950'
                  : 'bg-[#0066CC] hover:bg-[#0052A3] text-white dark:bg-[var(--tint)] dark:text-slate-950'
              }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Aide</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Collapsible Navigation Drawer (< lg) */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation FLUIDLAB"
          onClick={() => setDrawerOpen(false)}
          className="no-print lg:hidden fixed inset-0 z-50 flex bg-black/50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full flex flex-col border-r border-[var(--separator)] bg-[var(--surface)] shadow-2xl overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <div className="px-4 h-14 flex items-center justify-between border-b border-[var(--separator)] shrink-0">
              <span className="font-display text-lg font-bold tracking-tight text-[var(--label)]">
                FLUIDLAB
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fermer le menu"
                className="press min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--label-2)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label="Menu principal mobile" className="p-3 space-y-5 flex-1">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1">
                  <div className="px-3 pb-1 text-xs font-semibold text-[var(--label-2)]">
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
                        className={`press w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-cyan-500/12 text-[var(--tint)]'
                            : 'text-[var(--label-2)] hover:bg-black/5 dark:hover:bg-white/5 hover:text-[var(--label)]'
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

            <div className="p-4 border-t border-[var(--separator)] space-y-3 shrink-0">
              <button
                type="button"
                onClick={() => handleSelect('history')}
                className="press w-full min-h-[44px] text-left p-2.5 rounded-xl border border-[var(--separator)] bg-[var(--bg)] hover:border-[var(--tint)] cursor-pointer"
              >
                <div className="text-[11px] text-[var(--label-2)]">Projet actif</div>
                <div className="text-xs font-semibold text-[var(--label)] truncate">
                  {activeProjectName}
                </div>
              </button>
              {canShowInstall && (
                <button
                  type="button"
                  onClick={handleInstallAction}
                  className="press w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--tint)]/40 bg-cyan-500/10 text-[var(--tint)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{installLabel}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Top Toast Capsule (solid surface, reversible 6s Undo on deletions) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border bg-[var(--surface)] px-4 py-2.5 shadow-xl ${
            toast.type === 'error'
              ? 'border-rose-400 dark:border-rose-700 text-rose-800 dark:text-rose-200'
              : 'border-[var(--separator)] text-[var(--label)]'
          }`}
        >
          <span className="flex-1 text-sm font-medium leading-snug">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismissToast();
              }}
              className="press min-h-[44px] px-2.5 text-sm font-semibold text-[var(--tint)] whitespace-nowrap cursor-pointer shrink-0"
            >
              Annuler
            </button>
          )}
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Fermer la notification"
            className="press min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Workspace Shell */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex min-w-0">
        {desktopSidebarOpen && (
          <aside className="no-print hidden lg:flex flex-col w-60 shrink-0 border-r border-[var(--separator)] bg-[var(--surface)]/80 py-5 px-3">
          <nav aria-label="Espaces FLUIDLAB" className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-3 pb-1 text-xs font-semibold text-[var(--label-2)]">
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
                      className={`press w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-cyan-500/12 text-[var(--tint)]'
                          : 'text-[var(--label-2)] hover:bg-black/5 dark:hover:bg-white/5 hover:text-[var(--label)]'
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

          <div className="mt-auto pt-5 px-3 border-t border-[var(--separator)] space-y-3">
            <button
              type="button"
              onClick={() => handleSelect('history')}
              className="press w-full min-h-[44px] text-left p-2.5 rounded-xl border border-[var(--separator)] bg-[var(--bg)] hover:border-[var(--tint)] cursor-pointer"
            >
              <div className="text-[11px] text-[var(--label-2)]">Projet actif</div>
              <div className="text-xs font-semibold text-[var(--label)] truncate">
                {activeProjectName}
              </div>
            </button>

            <div className="flex items-start gap-2 text-xs text-[var(--label-2)] leading-relaxed">
              <ClipboardList className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-medium text-[var(--label)]">
                  {isOnline ? 'Calculs hors connexion prêts' : 'Mode hors ligne actif'}
                </p>
                <p>Calculs, pompes, courbes et PDF disponibles sans réseau.</p>
              </div>
            </div>

            {canShowInstall && (
              <button
                type="button"
                onClick={handleInstallAction}
                className="press w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--tint)]/40 bg-cyan-500/10 text-[var(--tint)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{installLabel}</span>
              </button>
            )}
          </div>
        </aside>
        )}

        <main className="flex-1 min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8 pb-[calc(49px+env(safe-area-inset-bottom)+24px)] lg:pb-8 print-container">
          {children}
        </main>
      </div>

      <footer className="no-print border-t border-[var(--separator)] bg-[var(--surface)] py-4 px-6 pb-[calc(49px+env(safe-area-inset-bottom)+16px)] lg:pb-4">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--label-2)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--label)]">FLUIDLAB</span>
            <span>Logiciel scientifique de mécanique des fluides et machines hydrauliques</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Responsable projet : Bienvenu Kalenga</span>
            <a
              href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
              className="press inline-flex items-center gap-1.5 font-medium text-[var(--tint)] hover:underline"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>bienvenukalenga07@gmail.com</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Surface 2/2 with backdrop-filter: Mobile Bottom TabBar + MoreSheet */}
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
            className="w-full max-w-sm rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-5 space-y-4 text-sm shadow-2xl"
          >
            <h3 id="ios-install-guide-title" className="text-base font-semibold text-[var(--label)]">
              Installer FLUIDLAB sur iPhone / iPad
            </h3>
            <p className="text-[var(--label-2)] leading-relaxed">
              1. Touchez le bouton <strong>Partager</strong> dans Safari.
              <br />
              2. Sélectionnez <strong>Sur l’écran d’accueil</strong> pour accéder aux calculateurs hors ligne et préserver vos données locales.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="press w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--label)] text-[var(--bg)] font-medium cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
