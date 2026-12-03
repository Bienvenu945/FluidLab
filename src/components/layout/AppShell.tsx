import React, { useState } from 'react';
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
  Menu,
  MessageSquareText,
  Network,
  Search,
  Settings,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/useOfflineAndPwa';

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
      { id: 'networks', label: 'Réseaux maillés', icon: Network },
      { id: 'calculator', label: 'Calculs SI', icon: Calculator },
      { id: 'tp', label: 'Rapports techniques', icon: FileSpreadsheet },
      { id: 'history', label: 'Projets & Historique', icon: FolderKanban },
    ],
  },
  {
    title: 'Référence & Apprentissage',
    items: [
      { id: 'library', label: 'Bibliothèque & RAG', icon: BookOpen },
      { id: 'lab', label: 'Banc 1D animé', icon: Activity },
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

const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

const HEADER_LINKS: Array<{ id: NavSectionId; label: string }> = [
  { id: 'dashboard', label: 'Vue d’ensemble' },
  { id: 'calculator', label: 'Calculs' },
  { id: 'pumps', label: 'Pompes' },
  { id: 'networks', label: 'Réseaux' },
  { id: 'lab', label: 'Banc 1D' },
];

export function AppShell({
  activeSection,
  activeProjectName,
  onNavigate,
  onOpenCommandPalette,
  toast,
  onDismissToast,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleSelect = (id: NavSectionId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 cursor-pointer"
          >
            FLUIDLAB
          </button>

          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {HEADER_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-sky-600 text-sky-700 dark:text-sky-400'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('assistant')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'assistant'
                  ? 'bg-sky-700 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              Assistant IA
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigation mobile"
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            {ALL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg border text-left transition-colors ${
                    isActive
                      ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Workspace Shell */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <aside className="no-print hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-5 px-3">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="mb-5 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 text-xs text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Accès rapide…</span>
            </span>
            <kbd className="font-mono text-[10px] text-slate-400 shrink-0">Ctrl+K</kbd>
          </button>

          <nav aria-label="Espaces FLUIDLAB" className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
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
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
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
              className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 cursor-pointer"
            >
              <div className="text-[11px] text-slate-500">Projet actif</div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {activeProjectName}
              </div>
            </button>

            <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <ClipboardList className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-300">
                  {isOnline ? 'Moteur autonome SI' : 'Mode hors ligne actif'}
                </p>
                <p>Calculs, pompes, ECharts et PDF disponibles sans connexion.</p>
              </div>
            </div>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Installer hors ligne</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIosGuide(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Installer sur iOS</span>
              </button>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 print-container">
          {toast && (
            <div
              role="status"
              className={`no-print mb-6 flex items-center justify-between gap-4 px-4 py-3 rounded-lg border text-sm ${
                toast.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  : toast.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Fermer la notification"
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {children}
        </main>
      </div>

      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">FLUIDLAB</span>
            <span aria-hidden="true">·</span>
            <span>Logiciel scientifique de mécanique des fluides & machines hydrauliques</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Responsable projet : Bienvenu Kalenga</span>
            <span aria-hidden="true">·</span>
            <a
              href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
              className="inline-flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-400 hover:underline"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>bienvenukalenga07@gmail.com</span>
            </a>
          </div>
        </div>
      </footer>
      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/90 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-200 shadow-sm"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Hors ligne — Calculateurs, données locales et graphiques opérationnels</span>
        </div>
      )}

      {showIosGuide && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Installer FLUIDLAB sur iOS / Safari
            </h3>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              1. Touchez le bouton <strong>Partager</strong> dans Safari.
              <br />
              2. Sélectionnez <strong>Sur l’écran d’accueil</strong> pour accéder aux calculateurs hors ligne.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
