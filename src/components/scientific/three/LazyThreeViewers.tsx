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

/**
 * Placeholder commun à toutes les visualisations tridimensionnelles.
 * Les scènes 3D ne sont pas montées : elles pourront être réactivées lors
 * d'une prochaine mise à jour, sans modifier les modules de calcul.
 */
function ComingSoon3D({ height = 360 }: { height?: number }) {
  return (
    <section
      aria-label="Visualisation 3D"
      className="w-full min-w-0 rounded-2xl border border-[var(--separator)] bg-[var(--surface)] flex flex-col items-center justify-center gap-4 px-5 py-8 text-center"
      style={{ minHeight: height }}
    >
      <div
        className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--separator)] bg-[var(--tint)]/10 text-[var(--tint)]"
        aria-hidden="true"
      >
        <span className="text-2xl">◇</span>
      </div>
      <div className="max-w-md space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--label-2)]">
          Visualisation 3D
        </p>
        <h3 className="text-lg font-semibold text-[var(--label)]">
          Fonctionnalité à venir
        </h3>
        <p className="text-sm leading-relaxed text-[var(--label-2)]">
          Cette fonctionnalité sera disponible dans une prochaine mise à jour.
        </p>
      </div>
    </section>
  );
}

export function LazyFluidFlow3DViewer(props: FluidFlow3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 360} />;
}

export function LazyPump3DViewer(props: Pump3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 360} />;
}

export function LazyPumpFamily3DViewer(props: PumpFamily3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 360} />;
}

export function LazyTurbine3DViewer(props: Turbine3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 360} />;
}

export function LazyCompressor3DViewer(props: Compressor3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 360} />;
}

export function LazyEfficiencyHill3DChart(props: EfficiencyHill3DChartProps) {
  return <ComingSoon3D height={props.height ?? 360} />;
}

export function LazyUniversalMachine3DViewer(props: UniversalMachine3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 400} />;
}

export function LazyCustomGlb3DViewer(props: CustomGlb3DViewerProps) {
  return <ComingSoon3D height={props.height ?? 420} />;
}
