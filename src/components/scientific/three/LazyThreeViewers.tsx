import { Box, Info } from 'lucide-react';
import type { FluidFlow3DViewerProps } from './FluidFlow3DViewer';
import type { Pump3DViewerProps } from './Pump3DViewer';
import type { PumpFamily3DViewerProps } from './PumpFamily3DViewer';
import type { Turbine3DViewerProps } from './Turbine3DViewer';
import type { Compressor3DViewerProps } from './Compressor3DViewer';
import type { EfficiencyHill3DChartProps } from './EfficiencyHill3DChart';
import type { UniversalMachine3DViewerProps } from './UniversalMachine3DViewer';
import type { CustomGlb3DViewerProps } from './CustomGlb3DViewer';

export type { Pump3DMode } from './Pump3DViewer';
export type { PumpFamilyType } from './PumpFamily3DViewer';
export type { MachineViewerHandle } from './machine/MachineViewer';

export const OFFICIAL_3D_UNAVAILABLE_TITLE = 'Prévisualisation 3D indisponible';
export const OFFICIAL_3D_UNAVAILABLE_MESSAGE =
  'La prévisualisation 3D n’est pas disponible dans cette version de FLUIDLAB. Veuillez patienter jusqu’à une prochaine version pour retrouver cette fonctionnalité.';

interface DevelopmentPanelProps {
  height?: number;
  category: string;
  title: string;
}

/**
 * État officiel des panneaux de prévisualisation 3D dans cette édition.
 * Les composants et modèles d'origine restent conservés dans le dépôt pour
 * une réactivation ultérieure ; aucun moteur WebGL / Three.js n'est initialisé.
 */
function DevelopmentPanel({
  height = 360,
  category,
  title,
}: DevelopmentPanelProps) {
  return (
    <section
      aria-label={`${OFFICIAL_3D_UNAVAILABLE_TITLE} : ${title}`}
      className="relative isolate flex w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--separator)] bg-[var(--surface)] px-5 py-8 text-center"
      style={{
        minHeight: height,
        backgroundImage:
          'radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--tint) 10%, transparent), transparent 68%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(var(--separator) 1px, transparent 1px), linear-gradient(90deg, var(--separator) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'linear-gradient(to bottom, black, transparent 82%)',
        }}
      />

      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--tint)]/25 bg-[var(--tint)]/10 text-[var(--tint)] shadow-sm">
        <Box aria-hidden="true" size={27} strokeWidth={1.6} />
      </div>

      <div className="flex max-w-xl flex-col items-center gap-2.5">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--label-2)]">
          {category}
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-[var(--label)] sm:text-xl">
          {OFFICIAL_3D_UNAVAILABLE_TITLE}
        </h3>
        <p className="max-w-lg text-sm leading-relaxed text-[var(--label-2)]">
          {OFFICIAL_3D_UNAVAILABLE_MESSAGE}
        </p>

        <span
          role="status"
          className="mt-1.5 inline-flex min-h-8 items-center gap-2 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--label-2)]"
        >
          <Info aria-hidden="true" size={14} className="text-[var(--tint)] shrink-0" />
          <span>{title}</span>
        </span>
      </div>
    </section>
  );
}

export function LazyFluidFlow3DViewer(props: FluidFlow3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Mécanique des fluides"
      title="Visualisation de l’écoulement"
    />
  );
}

export function LazyPump3DViewer(props: Pump3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines hydrauliques"
      title="Visualisation 3D de la pompe"
    />
  );
}

export function LazyPumpFamily3DViewer(props: PumpFamily3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines hydrauliques"
      title="Familles de pompes en 3D"
    />
  );
}

export function LazyTurbine3DViewer(props: Turbine3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines hydrauliques"
      title="Visualisation 3D de la turbine"
    />
  );
}

export function LazyCompressor3DViewer(props: Compressor3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Machines thermiques"
      title="Visualisation 3D du compresseur"
    />
  );
}

export function LazyEfficiencyHill3DChart(props: EfficiencyHill3DChartProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 360}
      category="Analyse des performances"
      title="Carte de rendement tridimensionnelle"
    />
  );
}

export function LazyUniversalMachine3DViewer(props: UniversalMachine3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 400}
      category="Visualisation des machines"
      title="Explorateur 3D des composants"
    />
  );
}

export function LazyCustomGlb3DViewer(props: CustomGlb3DViewerProps) {
  return (
    <DevelopmentPanel
      height={props.height ?? 420}
      category="Modèles CAO importés"
      title="Aperçu du modèle 3D"
    />
  );
}
