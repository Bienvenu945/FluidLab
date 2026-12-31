import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Box,
  Calculator,
  Check,
  ClipboardList,
  Compass,
  Copy,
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
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  Search,
  Settings,
  Sun,
  WifiOff,
  Wind,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/useOfflineAndPwa';
import { useI18n } from '../../i18n/I18nContext';
import { BackToTopButton } from '../motion';
import { FloatingSupportWidget } from '../ui/FloatingSupportWidget';
import { PrivacyNoticeBanner } from '../ui/PrivacyNoticeBanner';
import { ScrollProgressBar } from '../ui/ScrollProgressBar';
import { MobileNavDrawer } from './MobileNavDrawer';
import { DropdownNavItem, NavDropdownMenu } from './NavDropdownMenu';
import { BottomNavBar } from './BottomNavBar';

export type NavSectionId =
  | 'dashboard'
  | 'datasets'
  | 'pumps'
  | 'turbines'
  | 'compressors'
  | 'models'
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
  isDarkTheme: boolean;
  onToggleTheme: () => void;
  onNavigate: (section: NavSectionId) => void;
  onOpenCommandPalette: () => void;
  onNotify: (type: 'success' | 'info' | 'error', message: string) => void;
  toast: ToastNotice | null;
  onDismissToast: () => void;
  children: React.ReactNode;
}

interface DropdownDomain {
  id: string;
  label: string;
  items: DropdownNavItem[];
}

export function AppShell({
  activeSection,
  activeProjectName,
  isDarkTheme,
  onToggleTheme,
  onNavigate,
  onOpenCommandPalette,
  onNotify,
  toast,
  onDismissToast,
  children,
}: AppShellProps) {
  const t = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showFirstRunGuide, setShowFirstRunGuide] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('fluidlab-first-run-guide-v1') === null;
  });
  const [guideStep, setGuideStep] = useState(0);
  const guideSteps = t.locale === 'en'
    ? [
        { title: 'Your engineering workspace', body: 'Start from the dashboard to find your recent work, open a project and access the main FLUIDLAB workspaces.' },
        { title: 'Calculate with confidence', body: 'Open the calculator to choose a fluid mechanics tool, enter values with their units and review the assumptions and results.' },
        { title: 'Explore machines and systems', body: 'Use Pumps, Turbines, Compressors and Networks to study equipment, operating points and hydraulic circuits.' },
        { title: 'Keep and share your work', body: 'Save studies in your workspace, consult the library and exercises, then prepare technical reports and print or export them.' },
      ]
    : [
        { title: 'Votre espace de travail', body: 'Commencez par le tableau de bord pour retrouver vos travaux récents, ouvrir un projet et accéder aux espaces principaux de FLUIDLAB.' },
        { title: 'Calculer avec méthode', body: 'Ouvrez la Calculatrice, choisissez un outil de mécanique des fluides, saisissez les valeurs avec leurs unités et consultez les hypothèses et résultats.' },
        { title: 'Explorer les machines et les réseaux', body: 'Utilisez les espaces Pompes, Turbines, Compresseurs et Réseaux pour étudier les équipements, les points de fonctionnement et les circuits hydrauliques.' },
        { title: 'Conserver et exploiter vos travaux', body: 'Enregistrez vos études dans votre espace de travail, consultez la bibliothèque et les exercices, puis préparez vos rapports techniques.' },
      ];
  const closeFirstRunGuide = (completed: boolean) => {
    window.localStorage.setItem('fluidlab-first-run-guide-v1', completed ? 'completed' : 'skipped');
    setShowFirstRunGuide(false);
    setGuideStep(0);
  };
  const [scrolled, setScrolled] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const isHome = activeSection === 'dashboard';

  const dropdownDomains: DropdownDomain[] = useMemo(
    () => [
      {
        id: 'machines',
        label: t.dropdownGroups.machines,
        items: [
          { id: 'pumps', label: t.sections.pumps, description: t.sectionHints.pumps, icon: Gauge },
          {
            id: 'turbines',
            label: t.sections.turbines,
            description: t.sectionHints.turbines,
            icon: Fan,
          },
          {
            id: 'compressors',
            label: t.sections.compressors,
            description: t.sectionHints.compressors,
            icon: Wind,
          },
          {
            id: 'models',
            label: t.sections.models,
            description: t.sectionHints.models,
            icon: Box,
          },
        ],
      },
      {
        id: 'calculation',
        label: t.dropdownGroups.calculation,
        items: [
          {
            id: 'calculator',
            label: t.sections.calculator,
            description: t.sectionHints.calculator,
            icon: Calculator,
          },
          {
            id: 'networks',
            label: t.sections.networks,
            description: t.sectionHints.networks,
            icon: Network,
          },
          {
            id: 'datasets',
            label: t.sections.datasets,
            description: t.sectionHints.datasets,
            icon: Database,
          },
        ],
      },
      {
        id: 'labReports',
        label: t.dropdownGroups.labReports,
        items: [
          { id: 'lab', label: t.sections.lab, description: t.sectionHints.lab, icon: Activity },
          {
            id: 'tp',
            label: t.sections.tp,
            description: t.sectionHints.tp,
            icon: FileSpreadsheet,
          },
          {
            id: 'history',
            label: t.sections.history,
            description: t.sectionHints.history,
            icon: FolderKanban,
          },
        ],
      },
      {
        id: 'resources',
        label: t.dropdownGroups.resources,
        items: [
          {
            id: 'library',
            label: t.sections.library,
            description: t.sectionHints.library,
            icon: BookOpen,
          },
          {
            id: 'exercises',
            label: t.sections.exercises,
            description: t.sectionHints.exercises,
            icon: GraduationCap,
          },
          {
            id: 'help',
            label: t.sections.help,
            description: t.sectionHints.help,
            icon: HelpCircle,
          },
          {
            id: 'settings',
            label: t.sections.settings,
            description: t.sectionHints.settings,
            icon: Settings,
          },
        ],
      },
    ],
    [t]
  );

  useEffect(() => {
    const onScroll = () => {
      setScrolled((window.scrollY || 0) > 14);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!showIosGuide && !drawerOpen && !showFirstRunGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIosGuide(false);
        setDrawerOpen(false);
        if (showFirstRunGuide) closeFirstRunGuide(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIosGuide, drawerOpen, showFirstRunGuide]);

  const handleSelect = (id: NavSectionId) => {
    onNavigate(id);
    setOpenDropdownId(null);
    setDrawerOpen(false);
  };

  const canShowInstall = !isInstalled && (isInstallable || isIOS);
  const installLabel = isInstallable ? t.shell.installOffline : t.shell.installIos;
  const handleInstallAction = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIosGuide(true);
    }
  };

  const headerClass = scrolled
    ? 'glass border-[var(--separator)] shadow-sm'
    : 'glass border-[var(--separator)]';

  const handleCopyFooterEmail = async () => {
    const email = 'factoengineering.group@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      onNotify(
        'success',
        t.locale === 'en' ? 'Contact email copied to clipboard.' : 'Adresse e-mail copiée dans le presse-papiers.'
      );
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      onNotify('info', email);
    }
  };

  const logoUrl = `${import.meta.env.BASE_URL}assets/brand/wordmark.svg`;

  return (
    <div className="min-h-dvh flex flex-col overflow-x-hidden bg-[var(--bg)] text-[var(--label)]">
      <a
        href="#main-content"
        className="no-print sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-[10px] focus:bg-cyan-400 focus:text-slate-950 focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {t.locale === 'en' ? 'Skip to main content' : 'Aller au contenu principal'}
      </a>

      <ScrollProgressBar />

      {/* 3-Zone Sticky Top Navigation with Dropdown Menus */}
      <header
        className={`no-print sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 pt-[env(safe-area-inset-top)] ${headerClass}`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 xl:gap-4">
          {/* Zone 1: Brand + Context Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={drawerOpen}
              className="lg:hidden press min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            {!isHome && (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen((v) => !v)}
                aria-label={
                  desktopSidebarOpen ? 'Replier la barre latérale' : 'Déplier la barre latérale'
                }
                className="hidden lg:inline-flex press min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer shrink-0"
              >
                {desktopSidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="press min-h-[44px] inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer text-[var(--label)]"
            >
              <img
                src={logoUrl}
                alt="FluidLab"
                className="h-9 w-[clamp(112px,13vw,164px)] object-contain shrink-0"
              />
            </button>
          </div>

          {/* Zone 2: Center 1-Line Dropdown Menu Triggers (Desktop lg+) */}
          <nav
            aria-label="Menu principal FLUIDLAB"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 min-w-0"
          >
            {dropdownDomains.map((domain) => (
              <NavDropdownMenu
                key={domain.id}
                id={domain.id}
                label={domain.label}
                items={domain.items}
                activeSection={activeSection}
                isOpen={openDropdownId === domain.id}
                onOpenChange={(open) => setOpenDropdownId(open ? domain.id : null)}
                onSelect={handleSelect}
              />
            ))}
          </nav>

          {/* Zone 3: Search Palette + 1 Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={t.shell.searchButton}
              className="press min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-2 px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] hover:border-[var(--tint)] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 text-[var(--tint)] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.shell.searchButton}</span>
              <kbd className="hidden xl:inline font-mono text-xs text-[var(--label-2)]">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => handleSelect(isHome ? 'calculator' : 'help')}
              className={`press min-h-[40px] px-3.5 sm:px-4 text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeSection === 'help'
                  ? 'border border-[var(--tint)] bg-[var(--accent)] text-[var(--tint)]'
                  : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]'
              }`}
            >
              {isHome ? (
                <>
                  <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.shell.workspaceCta}</span>
                </>
              ) : (
                <>
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.shell.helpButton}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        open={drawerOpen}
        domains={dropdownDomains}
        activeSection={activeSection}
        activeProjectName={activeProjectName}
        canShowInstall={canShowInstall}
        installLabel={installLabel}
        onInstallAction={handleInstallAction}
        onSelect={handleSelect}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Fixed Top Toast Capsule */}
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

      {/* Main Content Shell */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex min-w-0">
        {!isHome && desktopSidebarOpen && (
          <aside className="no-print hidden lg:flex sticky top-[calc(4rem+env(safe-area-inset-top))] h-[calc(100dvh-4rem-env(safe-area-inset-top))] self-start flex-col w-60 shrink-0 overflow-y-auto overscroll-contain border-r border-[var(--separator)] bg-[var(--surface)]/80 py-5 px-3">
            <nav aria-label="Espaces FLUIDLAB" className="space-y-4">
              {dropdownDomains.map((domain) => (
                <div key={domain.id} className="space-y-1">
                  <div className="px-3 pb-1 text-xs font-semibold text-[var(--label-2)]">
                    {domain.label}
                  </div>
                  {domain.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`press w-full min-h-[40px] flex items-center gap-3 px-3 py-1.5 text-sm font-medium rounded-xl whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-[var(--surface-2)] text-[var(--tint)]'
                            : 'text-[var(--label-2)] hover:bg-[var(--surface-2)] hover:text-[var(--label)]'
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
                <div className="text-xs text-[var(--label-2)]">{t.shell.activeProject}</div>
                <div className="text-xs font-semibold text-[var(--label)] truncate">
                  {activeProjectName}
                </div>
              </button>

              <div className="flex items-start gap-2 text-xs text-[var(--label-2)] leading-relaxed">
                <ClipboardList className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[var(--label)]">
                    {isOnline ? t.shell.offlineReady : t.shell.offlineActive}
                  </p>
                  <p>{t.shell.offlineSubtitle}</p>
                </div>
              </div>

              {canShowInstall && (
                <button
                  type="button"
                  onClick={handleInstallAction}
                  className="press w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--tint)]/40 bg-[var(--surface-2)] text-[var(--tint)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{installLabel}</span>
                </button>
              )}
            </div>
          </aside>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 min-w-0 overflow-x-hidden print-container focus:outline-none ${
            isHome
              ? 'px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-28 lg:pb-16'
              : 'p-4 sm:p-6 lg:p-8 pb-28 lg:pb-16'
          }`}
        >
          {children}
        </main>
      </div>

      <footer className="no-print border-t py-6 px-6 border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)]">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-[var(--label)]">FLUIDLAB</span>
            <span>{t.shell.footerSummary}</span>
            <span>
              {t.locale === 'en' ? 'Updated Dec 31, 2026' : 'Mis à jour le 31 décembre 2026'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              {isDarkTheme ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[var(--tint)]" aria-hidden="true" />
              )}
              <span>{isDarkTheme ? (t.locale === 'en' ? 'Light' : 'Clair') : t.locale === 'en' ? 'Dark' : 'Sombre'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[var(--tint)]" aria-hidden="true" />
              <span>{t.locale === 'en' ? 'Print view' : 'Imprimer'}</span>
            </button>

            <button
              type="button"
              onClick={() => { setGuideStep(0); setShowFirstRunGuide(true); }}
              className="press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[var(--tint)]" aria-hidden="true" />
              <span>{t.locale === 'en' ? 'Getting started' : 'Guide de démarrage'}</span>
            </button>
            <span>{t.shell.projectLead}</span>
            <div className="inline-flex items-center gap-1">
              <a
                href="mailto:factoengineering.group@gmail.com?subject=FLUIDLAB%20-%20Contact"
                className="press inline-flex items-center gap-1.5 font-medium text-[var(--tint)] hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>factoengineering.group@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyFooterEmail()}
                aria-label={t.locale === 'en' ? 'Copy email address' : 'Copier l’adresse e-mail'}
                title={t.locale === 'en' ? 'Copy email' : 'Copier l’e-mail'}
                className="press p-1 rounded hover:bg-[var(--surface-2)] text-[var(--label-2)] hover:text-[var(--tint)] cursor-pointer"
              >
                {copiedEmail ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </footer>

      <FloatingSupportWidget
        isDarkTheme={isDarkTheme}
        onToggleTheme={onToggleTheme}
        onNavigate={handleSelect}
        onNotify={onNotify}
      />

      <BackToTopButton />

      {isOnline && (
        <PrivacyNoticeBanner onOpenSettings={() => handleSelect('settings')} />
      )}

      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-24 lg:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/95 px-3 py-2 text-xs font-medium text-amber-950 dark:text-amber-200 shadow-sm"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t.shell.offlineBanner}</span>
        </div>
      )}


      {showFirstRunGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fluidlab-first-run-title"
          onClick={() => closeFirstRunGuide(false)}
          className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-6"
        >
          <section
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--separator)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="relative overflow-hidden border-b border-[var(--separator)] bg-[var(--surface-2)] px-6 py-6 sm:px-8">
              <div className="absolute -right-10 -top-14 h-40 w-40 rounded-full border-[18px] border-[var(--tint)]/10" aria-hidden="true" />
              <div className="relative flex items-center gap-3">
                <img src={logoUrl} alt="FLUIDLAB" className="h-9 w-36 object-contain object-left" />
                <span className="rounded-full border border-[var(--tint)]/30 bg-[var(--tint)]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--tint)]">
                  {t.locale === 'en' ? 'Quick tour' : 'Prise en main'}
                </span>
              </div>
              <h2 id="fluidlab-first-run-title" className="relative mt-5 text-xl font-semibold tracking-tight text-[var(--label)] sm:text-2xl">
                {guideStep === 0
                  ? (t.locale === 'en' ? 'Welcome to FLUIDLAB' : 'Bienvenue dans FLUIDLAB')
                  : guideSteps[guideStep - 1].title}
              </h2>
              <p className="relative mt-2 max-w-lg text-sm leading-relaxed text-[var(--label-2)]">
                {guideStep === 0
                  ? (t.locale === 'en' ? 'A short optional tour to help you find your way around your fluid mechanics workspace.' : 'Une courte visite facultative pour découvrir votre environnement de mécanique des fluides et savoir où commencer.')
                  : guideSteps[guideStep - 1].body}
              </p>
            </div>
            <div className="space-y-5 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-1.5" aria-label={t.locale === 'en' ? 'Guide progress' : 'Progression du guide'}>
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className={`h-1.5 flex-1 rounded-full ${index <= guideStep ? 'bg-[var(--tint)]' : 'bg-[var(--separator)]'}`} />
                ))}
              </div>
              {guideStep === 0 ? (
                <div className="rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)] p-4 text-xs leading-relaxed text-[var(--label-2)]">
                  {t.locale === 'en'
                    ? 'You can follow the four steps now or skip this tour and explore the application freely. You can reopen this guide at any time from the footer.'
                    : 'Vous pouvez suivre les quatre étapes maintenant ou ignorer la visite et explorer librement l’application. Le guide restera accessible à tout moment depuis le pied de page.'}
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)] p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--tint)]/10 text-sm font-semibold text-[var(--tint)]">{guideStep}</span>
                  <p className="text-xs leading-relaxed text-[var(--label-2)]">
                    {t.locale === 'en' ? 'Tip: you can return to this guide whenever you need it.' : 'Conseil : vous pourrez revenir à ce guide chaque fois que vous en aurez besoin.'}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" onClick={() => closeFirstRunGuide(false)} className="press min-h-10 rounded-xl px-3 text-sm font-medium text-[var(--label-2)] hover:bg-[var(--surface-2)]">
                  {t.locale === 'en' ? 'Skip tour' : 'Passer le guide'}
                </button>
                <div className="flex items-center gap-2">
                  {guideStep > 0 && (
                    <button type="button" onClick={() => setGuideStep((step) => Math.max(0, step - 1))} className="press inline-flex min-h-10 items-center gap-1 rounded-xl border border-[var(--separator)] px-3 text-sm font-medium text-[var(--label)]">
                      {t.locale === 'en' ? 'Back' : 'Retour'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => guideStep === 4 ? closeFirstRunGuide(true) : setGuideStep((step) => Math.min(4, step + 1))}
                    className="press inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                  >
                    {guideStep === 4
                      ? (t.locale === 'en' ? 'Finish' : 'Terminer')
                      : guideStep === 0
                        ? (t.locale === 'en' ? 'Start the guide' : 'Suivre le guide')
                        : (t.locale === 'en' ? 'Next' : 'Suivant')}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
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
      {isMobileViewport && (
        <BottomNavBar
          activeSection={activeSection}
          onNavigate={handleSelect}
          onOpenMenu={() => setDrawerOpen(true)}
        />
      )}
    </div>
  );
}
