import { Calculator, Compass, Ellipsis, Gauge, GraduationCap } from 'lucide-react';
import type { NavSectionId } from './AppShell';

const PRIMARY_TABS: ReadonlyArray<{
  id: NavSectionId;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'dashboard', label: 'Accueil', icon: Compass },
  { id: 'calculator', label: 'Calculs', icon: Calculator },
  { id: 'pumps', label: 'Pompes', icon: Gauge },
  { id: 'exercises', label: 'Apprendre', icon: GraduationCap },
];

interface TabBarProps {
  activeSection: NavSectionId;
  moreOpen: boolean;
  onNavigate: (id: NavSectionId) => void;
  onOpenMore: () => void;
}

export function TabBar({ activeSection, moreOpen, onNavigate, onOpenMore }: TabBarProps) {
  const isMoreSection = !PRIMARY_TABS.some((t) => t.id === activeSection);
  const itemClass =
    'press flex min-h-[49px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer';

  return (
    <nav
      aria-label="Navigation mobile par onglets"
      className="glass no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 dark:border-slate-800 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {PRIMARY_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id && !moreOpen;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`${itemClass} ${
                  isActive
                    ? 'text-[#0066CC] dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                <span>{label}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onOpenMore}
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            className={`${itemClass} ${
              moreOpen || isMoreSection
                ? 'text-[#0066CC] dark:text-sky-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Ellipsis className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
            <span>Plus</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
