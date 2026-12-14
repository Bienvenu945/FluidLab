import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Box,
  Calculator,
  Check,
  ClipboardList,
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
import { BackToTopButton, CustomCursor, MagneticButton } from '../motion';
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
  const [scrolled, setScrolled] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const isShowcase = activeSection === 'dashboard';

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

  const headerClass = isShowcase
    ? scrolled
      ? 'bg-[#060C18]/90 border-cyan-400/20 shadow-[0_14px_40px_rgba(2,6,23,0.72)] backdrop-blur-2xl'
      : 'bg-[#060C18]/70 border-white/10 backdrop-blur-xl'
    : scrolled
      ? 'glass border-[var(--separator)] shadow-sm'
      : 'glass border-[var(--separator)]';

  const handleCopyFooterEmail = async () => {
    const email = 'bienvenukalenga07@gmail.com';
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

  const logoUrl = `${import.meta.env.BASE_URL}assets/aistudio/file_000000009f9c8211b9d9456486457061_36f55972.png`;

  return (
    <div
      className={`min-h-dvh flex flex-col overflow-x-hidden ${
        isShowcase ? 'bg-[#060C18] text-slate-100' : 'bg-[var(--bg)] text-[var(--label)]'
      }`}
    >
      <a
        href="#main-content"
        className="no-print sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-[10px] focus:bg-cyan-400 focus:text-slate-950 focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {t.locale === 'en' ? 'Skip to main content' : 'Aller au contenu principal'}
      </a>

      <ScrollProgressBar />
      <CustomCursor />

      {/* 3-Zone Sticky Top Navigation with Dropdown Menus */}
      <header
        className={`no-print sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 pt-[env(safe-area-inset-top)] ${headerClass}`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand + Context Toggle */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={drawerOpen}
              className={`lg:hidden press min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border cursor-pointer shrink-0 ${
                isShowcase
                  ? 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/10'
                  : 'border-[var(--separator)] bg-[var(--surface)] text-[var(--label)]'
              }`}
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            {!isShowcase && (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen((v) => !v)}
                aria-label={
                  desktopSidebarOpen ? 'Replier la barre latérale' : 'Déplier la barre latérale'
                }
                className="hidden lg:inline-flex hover-feedback press min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer shrink-0"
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
              className={`press min-h-[44px] inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer ${
                isShowcase ? 'text-white' : 'text-[var(--label)]'
              }`}
            >
              <img
                src={logoUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-[9px] object-cover ring-1 ring-white/15 shrink-0"
              />
              <span>
                Fluid<span className="text-orange-400">Lab</span>
              </span>
            </button>
          </div>

          {/* Zone 2: Center 1-Line Dropdown Menu Triggers (Desktop lg+) */}
          <nav
            aria-label="Menu principal FLUIDLAB"
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {dropdownDomains.map((domain) => (
              <NavDropdownMenu
                key={domain.id}
                id={domain.id}
                label={domain.label}
                items={domain.items}
                activeSection={activeSection}
                isOpen={openDropdownId === domain.id}
                isDarkShowcase={isShowcase}
                onOpenChange={(open) => setOpenDropdownId(open ? domain.id : null)}
                onSelect={handleSelect}
              />
            ))}
          </nav>

          {/* Zone 3: Search Palette + 1 Primary Magnetic CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={t.shell.searchButton}
              className={`hover-feedback press min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-2 px-3 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isShowcase
                  ? 'border-white/14 bg-white/5 text-slate-200 hover:border-cyan-400/45 hover:bg-white/8'
                  : 'border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] hover:border-cyan-500/45'
              }`}
            >
              <Search className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.shell.searchButton}</span>
              <kbd
                className={`hidden md:inline font-mono text-[11px] ${
                  isShowcase ? 'text-slate-400' : 'text-[var(--label-2)]'
                }`}
              >
                Ctrl+K
              </kbd>
            </button>

            <MagneticButton
              type="button"
              onClick={() => handleSelect(isShowcase ? 'calculator' : 'help')}
              className={`min-h-[40px] px-4 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                isShowcase
                  ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-[0_0_24px_rgba(249,115,22,0.28)]'
                  : activeSection === 'help'
                    ? 'bg-[#004C99] text-white dark:bg-[#2DA8C0] dark:text-slate-950'
                    : 'bg-[#0066CC] hover:bg-[#0052A3] text-white dark:bg-[var(--tint)] dark:text-slate-950'
              }`}
            >
              {isShowcase ? (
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
            </MagneticButton>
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
        {!isShowcase && desktopSidebarOpen && (
          <aside className="no-print hidden lg:flex flex-col w-60 shrink-0 border-r border-[var(--separator)] bg-[var(--surface)]/80 py-5 px-3">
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
                        className={`hover-feedback press w-full min-h-[40px] flex items-center gap-3 px-3 py-1.5 text-sm font-medium rounded-xl whitespace-nowrap cursor-pointer ${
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
                <div className="text-[11px] text-[var(--label-2)]">{t.shell.activeProject}</div>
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
                  className="press w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[var(--tint)]/40 bg-cyan-500/10 text-[var(--tint)] cursor-pointer"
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
            isShowcase ? 'px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-28 sm:pb-32' : 'p-4 sm:p-6 lg:p-8 pb-28 sm:pb-32'
          }`}
        >
          {children}
        </main>
      </div>

      <footer
        className={`no-print border-t py-6 px-6 ${
          isShowcase
            ? 'border-white/10 bg-[#05070B] text-slate-400'
            : 'border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`font-semibold ${isShowcase ? 'text-white' : 'text-[var(--label)]'}`}>
              FLUIDLAB
            </span>
            <span>{t.shell.footerSummary}</span>
            <span aria-hidden="true">|</span>
            <span>
              {t.locale === 'en' ? 'Updated Dec 10, 2026' : 'Mis à jour le 10 décembre 2026'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className={`press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border cursor-pointer ${
                isShowcase
                  ? 'border-white/12 bg-white/5 text-slate-200 hover:border-cyan-400/45'
                  : 'border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]'
              }`}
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
              className={`press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border cursor-pointer ${
                isShowcase
                  ? 'border-white/12 bg-white/5 text-slate-200 hover:border-cyan-400/45'
                  : 'border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]'
              }`}
            >
              <Printer className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>{t.locale === 'en' ? 'Print view' : 'Imprimer'}</span>
            </button>

            <span aria-hidden="true">|</span>
            <span>{t.shell.projectLead}</span>
            <div className="inline-flex items-center gap-1">
              <a
                href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
                className="hover-feedback press inline-flex items-center gap-1.5 font-medium text-cyan-400 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>bienvenukalenga07@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyFooterEmail()}
                aria-label={t.locale === 'en' ? 'Copy email address' : 'Copier l’adresse e-mail'}
                title={t.locale === 'en' ? 'Copy email' : 'Copier l’e-mail'}
                className="press p-1 rounded-[6px] hover:bg-white/10 text-slate-400 hover:text-cyan-300 cursor-pointer"
              >
                {copiedEmail ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </footer>

      <FloatingSupportWidget
        isShowcase={isShowcase}
        isDarkTheme={isDarkTheme}
        onToggleTheme={onToggleTheme}
        onNavigate={handleSelect}
        onNotify={onNotify}
      />

      <BackToTopButton />

      {isOnline && (
        <PrivacyNoticeBanner
          isShowcase={isShowcase}
          onOpenSettings={() => handleSelect('settings')}
        />
      )}

      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/95 px-3 py-2 text-xs font-medium text-amber-950 dark:text-amber-200 shadow-sm"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t.shell.offlineBanner}</span>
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
      <BottomNavBar
        activeSection={activeSection}
        onNavigate={handleSelect}
        onOpenMenu={() => setDrawerOpen(true)}
        isShowcase={isShowcase}
      />
    </div>
  );
}
