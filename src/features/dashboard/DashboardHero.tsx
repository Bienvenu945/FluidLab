import {
  Activity,
  BookOpen,
  Calculator,
  Camera,
  Droplets,
  Gauge,
  Info,
  Network,
  Search,
  Waves,
} from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import type { CalculatorToolId } from '../../physics/types';
import type { HelpTopicId } from '../help/HelpTutorialView';

interface DashboardHeroProps {
  isEn: boolean;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: 'hydrostatics' | 'pipe_flow' | 'bernoulli' | 'venturi') => void;
  onOpenHelpTopic?: (topic: HelpTopicId) => void;
  onOpenGallery?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAbout: () => void;
}

/**
 * Potential flow streamlines around a unit cylinder: psi = y * (1 - R^2 / r^2).
 * Generates clean SVG paths symmetrically above and below the stagnation axis.
 */
function buildCylinderStreamlines(): Array<{ id: string; d: string; opacity: number; slow?: boolean }> {
  const cx = 180;
  const cy = 46;
  const R = 17;
  const psiOffsets = [-30, -21, -12, -5, 5, 12, 21, 30];

  const solveYForPsi = (xRel: number, psiTarget: number): number => {
    let y = psiTarget;
    for (let iter = 0; iter < 8; iter++) {
      const r2 = Math.max(R * R * 1.02, xRel * xRel + y * y);
      const f = y * (1 - (R * R) / r2) - psiTarget;
      const df = 1 - (R * R * (xRel * xRel - y * y)) / (r2 * r2);
      if (Math.abs(df) > 1e-4) {
        y -= f / df;
      }
    }
    return y;
  };

  return psiOffsets.map((psi, idx) => {
    const pts: string[] = [];
    for (let x = 8; x <= 352; x += 12) {
      const xr = x - cx;
      const yr = solveYForPsi(xr, psi);
      const px = x.toFixed(1);
      const py = (cy + yr).toFixed(1);
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${px} ${py}`);
    }
    return {
      id: `stream_${idx}`,
      d: pts.join(' '),
      opacity: Math.abs(psi) <= 12 ? 0.8 : 0.45,
      slow: Math.abs(psi) >= 21,
    };
  });
}

const CYLINDER_STREAMLINES = buildCylinderStreamlines();

export function DashboardHero({
  isEn,
  onNavigate,
  onOpenCalculatorTool,
  onOpenLabExperiment,
  onOpenHelpTopic,
  onOpenGallery,
  onOpenCommandPalette,
  onOpenAbout,
}: DashboardHeroProps) {
  const logoSrc = `${import.meta.env.BASE_URL}assets/brand/logo.webp`;

  const shortcuts: Array<{
    id: string;
    label: string;
    icon: typeof Calculator;
    onClick: () => void;
  }> = [
    {
      id: 'colebrook',
      label: 'Colebrook',
      icon: Waves,
      onClick: () => onOpenCalculatorTool('head_loss'),
    },
    {
      id: 'reynolds',
      label: 'Reynolds',
      icon: Droplets,
      onClick: () => onOpenCalculatorTool('reynolds'),
    },
    {
      id: 'pumps',
      label: isEn ? 'Pumps H(Q)' : 'Pompes H(Q)',
      icon: Gauge,
      onClick: () => onNavigate('pumps'),
    },
    {
      id: 'networks',
      label: 'Hardy–Cross',
      icon: Network,
      onClick: () => onNavigate('networks'),
    },
    {
      id: 'gallery',
      label: isEn ? '32-Photo Gallery' : 'Galerie 32 photos',
      icon: Camera,
      onClick: () => (onOpenGallery ? onOpenGallery() : onNavigate('library')),
    },
  ];

  return (
    <section
      aria-label={isEn ? 'Workspace quick launch' : 'Accueil et accès rapide FLUIDLAB'}
      className="max-w-2xl mx-auto pt-4 sm:pt-10 pb-2 text-center space-y-8"
    >
      {/* Clean Identity + Calm Potential-Flow Visual Anchor */}
      <div className="space-y-4">
        <div className="inline-flex items-center justify-center gap-2.5">
          <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            className="w-8 h-8 rounded-[9px] object-cover ring-1 ring-[var(--separator)] shrink-0"
          />
          <span className="font-display text-sm font-bold tracking-[0.14em] text-[var(--label-2)] uppercase">
            FLUIDLAB
          </span>
        </div>

        <div className="mx-auto max-w-[360px]">
          <svg
            viewBox="0 0 360 92"
            aria-hidden="true"
            className="w-full h-[76px] sm:h-[88px] overflow-visible"
          >
            {CYLINDER_STREAMLINES.map((line) => (
              <path
                key={line.id}
                d={line.d}
                fill="none"
                stroke={line.slow ? 'var(--water)' : 'var(--tint)'}
                strokeWidth="1.35"
                strokeOpacity={line.opacity}
                strokeLinecap="round"
                className={`fluid-stream-line ${line.slow ? 'flow-slow' : 'flow-med'}`}
              />
            ))}
            <circle
              cx="180"
              cy="46"
              r="17"
              fill="var(--surface)"
              stroke="var(--separator)"
              strokeWidth="1.5"
            />
            <circle cx="180" cy="46" r="2.5" fill="var(--tint)" />
          </svg>
        </div>

        <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-tight text-[var(--label)] leading-[1.15]">
          {isEn ? 'What would you like to calculate?' : 'Que voulez-vous calculer ?'}
        </h1>
      </div>

      {/* Prominent Central Search Input Trigger (Command Palette) */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label={
            isEn
              ? 'Search a solver, 3D machine or reference equation'
              : 'Rechercher un solveur, une machine ou une formule'
          }
          className="press w-full min-h-[52px] px-4 sm:px-5 rounded-2xl border border-[var(--separator)] bg-[var(--surface)] hover:border-[var(--tint)] shadow-xs flex items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
        >
          <span className="flex items-center gap-3 min-w-0">
            <Search
              className="w-5 h-5 text-[var(--tint)] shrink-0 transition-transform duration-200 group-hover:scale-105"
              aria-hidden="true"
            />
            <span className="text-[15px] sm:text-base text-[var(--label-2)] truncate">
              {isEn
                ? 'Search a solver, pump, turbine or equation…'
                : 'Rechercher un solveur, une pompe, une turbine ou une formule…'}
            </span>
          </span>
          <kbd className="hidden sm:inline-flex items-center px-2 py-1 rounded-md border border-[var(--separator)] bg-[var(--surface-2)] font-mono text-xs text-[var(--label-2)] shrink-0">
            Ctrl+K
          </kbd>
        </button>

        {/* 5 Clean Engineering Shortcuts */}
        <div
          aria-label={isEn ? 'Direct engineering shortcuts' : 'Raccourcis directs'}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="press min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--separator)] bg-[var(--surface)] hover:border-[var(--tint)] hover:text-[var(--tint)] text-xs sm:text-[13px] font-medium text-[var(--label)] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 text-[var(--tint)] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet Secondary Links */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--label-2)]">
        <button
          type="button"
          onClick={() => (onOpenHelpTopic ? onOpenHelpTopic('beginner') : onNavigate('help'))}
          className="press inline-flex items-center gap-1.5 hover:text-[var(--tint)] transition-colors cursor-pointer min-h-[36px]"
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--tint)]" aria-hidden="true" />
          <span>{isEn ? 'Beginner tutorial' : 'Tutoriel débutant'}</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenLabExperiment('pipe_flow')}
          className="press inline-flex items-center gap-1.5 hover:text-[var(--tint)] transition-colors cursor-pointer min-h-[36px]"
        >
          <Activity className="w-3.5 h-3.5 text-[var(--tint)]" aria-hidden="true" />
          <span>{isEn ? '1D & Moody Lab' : 'Banc 1D & Moody'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenAbout}
          className="press inline-flex items-center gap-1.5 hover:text-[var(--tint)] transition-colors cursor-pointer min-h-[36px]"
        >
          <Info className="w-3.5 h-3.5 text-[var(--tint)]" aria-hidden="true" />
          <span>{isEn ? 'About' : 'À propos'}</span>
        </button>
      </div>
    </section>
  );
}
