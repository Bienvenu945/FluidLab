import { lazy, Suspense } from 'react';
import type { FluidFlow3DViewerProps } from './FluidFlow3DViewer';
import type { Pump3DViewerProps } from './Pump3DViewer';
import type { PumpFamily3DViewerProps } from './PumpFamily3DViewer';
import type { Turbine3DViewerProps } from './Turbine3DViewer';
import type { EfficiencyHill3DChartProps } from './EfficiencyHill3DChart';

export type { Pump3DMode } from './Pump3DViewer';
export type { PumpFamilyType } from './PumpFamily3DViewer';

const FluidFlow3DViewerLazy = lazy(() =>
  import('./FluidFlow3DViewer').then((m) => ({ default: m.FluidFlow3DViewer }))
);

const Pump3DViewerLazy = lazy(() =>
  import('./Pump3DViewer').then((m) => ({ default: m.Pump3DViewer }))
);

const PumpFamily3DViewerLazy = lazy(() =>
  import('./PumpFamily3DViewer').then((m) => ({ default: m.PumpFamily3DViewer }))
);

const Turbine3DViewerLazy = lazy(() =>
  import('./Turbine3DViewer').then((m) => ({ default: m.Turbine3DViewer }))
);

const EfficiencyHill3DChartLazy = lazy(() =>
  import('./EfficiencyHill3DChart').then((m) => ({ default: m.EfficiencyHill3DChart }))
);

function ThreeSceneFallback({ label, height = 340 }: { label: string; height?: number }) {
  return (
    <div
      style={{ minHeight: height }}
      className="w-full rounded-[14px] border border-[var(--separator)] bg-slate-950/90 text-slate-300 flex flex-col items-center justify-center gap-2 p-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="w-7 h-7 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
      <p className="text-[13px] font-medium">{label}</p>
    </div>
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
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement du prévisualisateur 3D de pompe…" height={props.height ?? 360} />}>
      <Pump3DViewerLazy {...props} />
    </Suspense>
  );
}

export function LazyPumpFamily3DViewer(props: PumpFamily3DViewerProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement de la machine 3D…" height={props.height ?? 360} />}>
      <PumpFamily3DViewerLazy {...props} />
    </Suspense>
  );
}

export function LazyTurbine3DViewer(props: Turbine3DViewerProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement de la turbine 3D…" height={props.height ?? 360} />}>
      <Turbine3DViewerLazy {...props} />
    </Suspense>
  );
}

export function LazyEfficiencyHill3DChart(props: EfficiencyHill3DChartProps) {
  return (
    <Suspense fallback={<ThreeSceneFallback label="Chargement de la surface 3D de rendement…" height={props.height ?? 350} />}>
      <EfficiencyHill3DChartLazy {...props} />
    </Suspense>
  );
}
