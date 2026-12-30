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
import { TopographyBackground } from '../../components/effects/TopographyBackground';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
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
 * Decorative engineering illustration; not presented as a live CFD solver output.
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
      if (Math.abs(df) > 1e-4) y -= f / df;
    }
    return y;
  };

  return psiOffsets.map((psi, idx) => {
    const pts: string[] = [];
    for (let x = 8; x <= 352; x += 12) {
      const xr = x - cx;
      const yr = solveYForPsi(xr, psi);
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(cy + yr).toFixed(1)}`);
    }
    return {
      id: `stream_${idx}`,
      d: pts.join(' '),
      opacity: Math.abs(psi) <= 12 ? 0.85 : 0.45,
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
  const logoSrc = `${import.meta.env.BASE_URL}assets/brand/wordmark.svg`;

  const shortcuts: Array<{
    id: string;
    label: string;
    description: string;
    icon: typeof Calculator;
    onClick: () => void;
  }> = [
    {
      id: 'colebrook',
      label: 'Colebrook',
      description: isEn ? 'Head losses' : 'Pertes de charge',
      icon: Waves,
      onClick: () => onOpenCalculatorTool('head_loss'),
    },
    {
      id: 'reynolds',
      label: 'Reynolds',
      description: isEn ? 'Flow regime' : 'Régime d’écoulement',
      icon: Droplets,
      onClick: () => onOpenCalculatorTool('reynolds'),
    },
    {
      id: 'pumps',
      label: isEn ? 'Pump analysis' : 'Étude des pompes',
      description: 'H(Q)',
      icon: Gauge,
      onClick: () => onNavigate('pumps'),
    },
    {
      id: 'networks',
      label: isEn ? 'Pipe networks' : 'Réseaux maillés',
      description: 'Hardy–Cross',
      icon: Network,
      onClick: () => onNavigate('networks'),
    },
    {
      id: 'gallery',
      label: isEn ? 'Equipment library' : 'Bibliothèque matériel',
      description: isEn ? '32 reference photos' : '32 photos de référence',
      icon: Camera,
      onClick: () => (onOpenGallery ? onOpenGallery() : onNavigate('library')),
    },
  ];

  return (
    <section
      aria-label={isEn ? 'Engineering workspace' : 'Espace de travail ingénierie'}
      className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8"
    >
      <Card className="relative isolate overflow-hidden rounded-[26px] shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-75"
          style={{
            background:
              'radial-gradient(ellipse at 88% 12%, color-mix(in srgb, var(--brand-primary) 20%, transparent), transparent 44%), radial-gradient(ellipse at 8% 100%, color-mix(in srgb, var(--tint) 12%, transparent), transparent 48%)',
          }}
        />
        <TopographyBackground />

        <div className="relative z-10 grid items-center gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(240px,320px)] lg:gap-8 lg:px-10 lg:py-10">
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-3">
                <img
                  src={logoSrc}
                  alt="FluidLab"
                  className="h-11 w-[min(54vw,240px)] object-contain object-left"
                />
                <span className="border-l border-[var(--separator)] pl-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--label-2)]">
                  {isEn ? 'Fluid engineering · SI' : 'Ingénierie des fluides · SI'}
                </span>
              </div>
            </div>

            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--tint)]">
                {isEn ? 'Engineering starts with a clear model' : 'L’ingénierie commence par un modèle clair'}
              </p>
              <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-[var(--label)] sm:text-4xl lg:text-[2.75rem]">
                {isEn ? 'Your fluid engineering workspace.' : 'Votre espace d’ingénierie des fluides.'}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-[var(--label-2)] sm:text-base">
                {isEn
                  ? 'Calculate, analyse and document hydraulic systems in a consistent scientific environment.'
                  : 'Calculez, analysez et documentez vos systèmes hydrauliques dans un environnement scientifique cohérent.'}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label={
                  isEn
                    ? 'Search a solver, 3D machine or reference equation'
                    : 'Rechercher un solveur, une machine ou une formule'
                }
                className="press group flex min-h-[54px] flex-1 items-center justify-between gap-3 rounded-2xl border border-[var(--separator)] bg-[var(--surface)] px-4 text-left shadow-xs transition-colors hover:border-[var(--tint)]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--tint)]">
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[var(--label)]">
                      {isEn ? 'Find a tool, machine or equation' : 'Rechercher un outil, une machine ou une formule'}
                    </span>
                    <span className="block truncate text-xs text-[var(--label-2)]">
                      {isEn ? 'Search across the FLUIDLAB workspace' : 'Explorer les outils de votre environnement FLUIDLAB'}
                    </span>
                  </span>
                </span>
                <kbd className="hidden shrink-0 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs text-[var(--label-2)] sm:inline-flex">
                  Ctrl K
                </kbd>
                <Search className="h-4 w-4 shrink-0 text-[var(--label-2)] sm:hidden" aria-hidden="true" />
              </button>

              <Button
                type="button"
                variant="default"
                size="lg"
                onClick={() => onNavigate('calculator')}
                className="min-h-[54px] shrink-0 rounded-2xl px-5"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                <span>{isEn ? 'SI Solvers' : 'Calculs SI'}</span>
              </Button>
            </div>
          </div>

          <div className="relative mx-auto hidden w-full max-w-[304px] lg:block" aria-hidden="true">
            <div className="absolute inset-5 rounded-full bg-[var(--tint)]/10 blur-3xl" />
            <div className="relative rounded-3xl border border-[var(--separator)] bg-[var(--surface)]/80 p-4 shadow-inner backdrop-blur-xl">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--label-2)]">
                  {isEn ? 'Flow field' : 'Champ d’écoulement'}
                </span>
                <Activity className="h-4 w-4 text-[var(--tint)]" />
              </div>
              <svg viewBox="0 0 360 92" className="h-auto w-full overflow-visible">
                {CYLINDER_STREAMLINES.map((line) => (
                  <path
                    key={line.id}
                    d={line.d}
                    fill="none"
                    stroke={line.slow ? 'var(--brand-primary)' : 'var(--tint)'}
                    strokeWidth="1.4"
                    strokeOpacity={line.opacity}
                    strokeLinecap="round"
                    className={`fluid-stream-line ${line.slow ? 'flow-slow' : 'flow-med'}`}
                  />
                ))}
                <circle cx="180" cy="46" r="17" fill="var(--surface)" stroke="var(--separator)" strokeWidth="1.5" />
                <circle cx="180" cy="46" r="2.5" fill="var(--tint)" />
              </svg>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--separator)] pt-3 text-xs text-[var(--label-2)]">
                <span>{isEn ? 'Potential flow · 2D' : 'Écoulement potentiel · 2D'}</span>
                <span className="font-mono">ψ = f(x, y)</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <div>
            <h2 className="text-base font-bold text-[var(--label)]">
              {isEn ? 'Quick access' : 'Accès rapide'}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--label-2)]">
              {isEn ? 'Go straight to your most-used engineering tools.' : 'Accédez directement aux outils essentiels.'}
            </p>
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--label-2)]">
            {isEn ? '5 workspaces' : '5 raccourcis'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
          {shortcuts.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="press group flex min-h-[78px] min-w-0 items-center gap-3 rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--tint)] hover:shadow-md cursor-pointer"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--tint)] transition-colors group-hover:border-[var(--tint)]/40 group-hover:bg-[var(--accent)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[var(--label)]">{item.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-[var(--label-2)]">{item.description}</span>
                </span>
                <span className="hidden font-mono text-xs text-[var(--label-2)] xl:block">0{index + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs font-medium text-[var(--label-2)]">
        <button
          type="button"
          onClick={() => (onOpenHelpTopic ? onOpenHelpTopic('beginner') : onNavigate('help'))}
          className="press inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[var(--tint)] cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5 text-[var(--tint)]" aria-hidden="true" />
          <span>{isEn ? 'Beginner guide' : 'Guide de démarrage'}</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenLabExperiment('pipe_flow')}
          className="press inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[var(--tint)] cursor-pointer"
        >
          <Activity className="h-3.5 w-3.5 text-[var(--tint)]" aria-hidden="true" />
          <span>{isEn ? '1D & Moody Lab' : 'Banc 1D & Moody'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenAbout}
          className="press inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[var(--tint)] cursor-pointer"
        >
          <Info className="h-3.5 w-3.5 text-[var(--tint)]" aria-hidden="true" />
          <span>{isEn ? 'About FLUIDLAB' : 'À propos de FLUIDLAB'}</span>
        </button>
      </div>
    </section>
  );
}
