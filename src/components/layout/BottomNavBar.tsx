import React from 'react';
import { motion } from 'motion/react';
import { Activity, Calculator, Gauge, Home, Menu } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { NavSectionId } from './AppShell';

interface BottomNavBarProps {
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  onOpenMenu: () => void;
  isShowcase?: boolean;
}

interface BottomNavItem {
  id: NavSectionId | 'menu';
  labelEn: string;
  labelFr: string;
  icon: React.ComponentType<{ className?: string }>;
  isMenuTrigger?: boolean;
}

const NAV_ITEMS: BottomNavItem[] = [
  {
    id: 'dashboard',
    labelEn: 'Home',
    labelFr: 'Accueil',
    icon: Home,
  },
  {
    id: 'calculator',
    labelEn: 'Solvers',
    labelFr: 'Calculs',
    icon: Calculator,
  },
  {
    id: 'pumps',
    labelEn: 'Machines',
    labelFr: 'Machines',
    icon: Gauge,
  },
  {
    id: 'lab',
    labelEn: 'Lab',
    labelFr: 'Labo',
    icon: Activity,
  },
  {
    id: 'menu',
    labelEn: 'Menu',
    labelFr: 'Menu',
    icon: Menu,
    isMenuTrigger: true,
  },
];

export function BottomNavBar({
  activeSection,
  onNavigate,
  onOpenMenu,
  isShowcase = true,
}: BottomNavBarProps) {
  const t = useI18n();
  const isEn = t.locale === 'en';

  return (
    <nav
      aria-label={isEn ? 'Mobile navigation' : 'Navigation mobile principale'}
      className="no-print fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] pointer-events-none"
    >
      <div className="max-w-lg mx-auto px-4 pb-2 pt-1 pointer-events-auto">
        <div
          className={`flex items-center justify-around h-16 px-2 rounded-2xl border shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl transition-colors ${
            isShowcase
              ? 'bg-[#060C18]/92 border-white/12 text-slate-300'
              : 'bg-[var(--surface)]/95 border-[var(--separator)] text-[var(--label-2)]'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label = isEn ? item.labelEn : item.labelFr;
            const isDestination = !item.isMenuTrigger;
            const isActive = isDestination && activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.isMenuTrigger) {
                    onOpenMenu();
                  } else {
                    onNavigate(item.id as NavSectionId);
                  }
                }}
                aria-current={isActive ? 'page' : undefined}
                aria-label={label}
                className={`relative flex flex-col items-center justify-center min-w-[56px] min-h-[48px] px-2 rounded-xl text-xs font-medium transition-colors cursor-pointer group ${
                  isActive
                    ? isShowcase
                      ? 'text-orange-400 font-semibold'
                      : 'text-[var(--tint)] font-semibold'
                    : isShowcase
                      ? 'text-slate-400 hover:text-white'
                      : 'text-[var(--label-2)] hover:text-[var(--label)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="bottomNavIndicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className={`absolute -top-1 w-6 h-0.5 rounded-full ${
                      isShowcase ? 'bg-orange-400 shadow-[0_0_8px_rgba(249,115,22,0.8)]' : 'bg-[var(--tint)]'
                    }`}
                  />
                )}
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'scale-105' : 'opacity-80'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[10px] mt-1 tracking-tight truncate max-w-[64px]">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
