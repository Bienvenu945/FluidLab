import { lazy, Suspense } from 'react';
import { OrbitLoader } from '../../ui/LoadingIndicators';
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

const FluidFlow3DViewerLazy = lazy(() =>
  import('./FluidFlow3DViewer').then((m) => ({ default: m.FluidFlow3DViewer }))
);

const EfficiencyHill3DChartLazy = lazy(() =>
  import('./EfficiencyHill3DChart').then((m) => ({ default: m.EfficiencyHill3DChart }))
);

const UniversalMachine3DViewerLazy = lazy(() =>
  import('./UniversalMachine3DViewer').then((m) => ({ default: m.UniversalMachine3DViewer }))
);

const CustomGlb3DViewerLazy = lazy(() =>
  import('./CustomGlb3DViewer').then((m) => ({ default: m.CustomGlb3DViewer }))
);

function ThreeSceneFallback({ label, height = 340 }: { label: string; height?: number }) {
  return (
    <div
      style={{ minHeight: height }}
      className="w-full rounded-[16px] border border-[var(--separator)] bg-slate-950/90 text-slate-300 flex flex-col items-center justify-center p-6 text-center"
    >
      <OrbitLoader label={label} />
    </div>
  );
}

/**
 * Placeholder temporaire pour les modèles d'équipements.
 * Les scènes Three.js restent dans le dépôt, mais ne sont plus chargées
 * tant que les modèles CAO SolidWorks ne sont pas prêts.
 */
function Machine3DComingSoon({
  title,
  height = 360,
}: {
  title: string;
  height?: number;
}) {
  return (
    <section
      aria-label={`Visualisation 3D : ${title}`}
      className="w-full rounded-2xl border border-[var(--separator)] bg-[var(--surface)] flex flex-col items-center justify-center gap-4 px-6 py-8 text-center"
      style={{ minHeight: height }}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--separator)] bg-[var(--tint)]/10 text-3xl text-[var(--tint)]" aria-hidden="true">
        ◈
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--label-2)]">
          Visualisation 3D
        </p>
        <h3 className="text-xl font-semibold text-[var(--label)]">
          En cours de développement
        </h3>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--label-2)]">
          Le modèle 3D de {title} sera intégré dans une prochaine mise à jour,
          après sa conception et sa préparation sous SOLIDWORKS.
        </p>
      </div>
      <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
        Fonctionnalité à venir
      </span>
    </section>
  );
}

export function LazyFluidFlow3DViewer(props: FluidFlow3DViewerProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement de la scène 3D d’écoulement…" height={props.height ?? 360} />}>
      <FluidFlow3DViewerLazy {...props} />
    </Suspense>
  );
}

export function LazyPump3DViewer(props: Pump3DViewerProps) {
  return <Machine3DComingSoon title="la pompe" height={props.height ?? 360} />;
}

export function LazyPumpFamily3DViewer(props: PumpFamily3DViewerProps) {
  return <Machine3DComingSoon title="cette famille de pompes" height={props.height ?? 360} />;
}

export function LazyTurbine3DViewer(props: Turbine3DViewerProps) {
  return <Machine3DComingSoon title="la turbine" height={props.height ?? 360} />;
}

export function LazyCompressor3DViewer(props: Compressor3DViewerProps) {
  return <Machine3DComingSoon title="le compresseur" height={props.height ?? 360} />;
}

export function LazyEfficiencyHill3DChart(props: EfficiencyHill3DChartProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement de la surface 3D de rendement…" height={props.height ?? 350} />}>
      <EfficiencyHill3DChartLazy {...props} />
    </Suspense>
  );
}

export function LazyUniversalMachine3DViewer(props: UniversalMachine3DViewerProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement de l’atelier 3D de la machine…" height={props.height ?? 400} />}>
      <UniversalMachine3DViewerLazy {...props} />
    </Suspense>
  );
}

export function LazyCustomGlb3DViewer(props: CustomGlb3DViewerProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement du modèle .glb personnalisé…" height={props.height ?? 420} />}>
      <CustomGlb3DViewerLazy {...props} />
    </Suspense>
  );
}
