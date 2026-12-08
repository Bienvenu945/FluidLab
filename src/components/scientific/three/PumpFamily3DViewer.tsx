import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  AXIAL_PUMP_DEFINITION,
  GEAR_PUMP_DEFINITION,
  PISTON_PUMP_DEFINITION,
} from '../../../data/machines/catalog';
import { MachineViewer, MachineViewerCameraPose } from './machine/MachineViewer';
import {
  AxialLiveParams,
  buildAxialPumpRig,
  buildGearPumpRig,
  buildPistonPumpRig,
  GearLiveParams,
  PistonLiveParams,
} from './machine/pumpFamiliesBuilders';

export type PumpFamilyType = 'gear' | 'piston' | 'axial';

export interface PumpFamily3DViewerProps {
  family: PumpFamilyType;
  gearParams?: GearLiveParams;
  pistonParams?: PistonLiveParams;
  axialParams?: AxialLiveParams;
  telemetrySummary: string;
  height?: number;
}

export function PumpFamily3DViewer({
  family,
  gearParams,
  pistonParams,
  axialParams,
  telemetrySummary,
  height = 410,
}: PumpFamily3DViewerProps) {
  const gearRef = useRef<GearLiveParams>(
    gearParams ?? { speedRpm: 1450, etaVolPct: 92, deltaPBar: 80 }
  );
  const pistonRef = useRef<PistonLiveParams>(
    pistonParams ?? { speedRpm: 300, strokeMm: 70, actingMode: 'double', headM: 45 }
  );
  const axialRef = useRef<AxialLiveParams>(
    axialParams ?? { speedRpm: 980, bladePitchDeg: 22, qM3h: 450, bepQM3h: 450 }
  );

  useEffect(() => {
    if (gearParams) gearRef.current = gearParams;
  }, [gearParams]);

  useEffect(() => {
    if (pistonParams) pistonRef.current = pistonParams;
  }, [pistonParams]);

  useEffect(() => {
    if (axialParams) axialRef.current = axialParams;
  }, [axialParams]);

  const definition = useMemo(() => {
    if (family === 'gear') return GEAR_PUMP_DEFINITION;
    if (family === 'piston') return PISTON_PUMP_DEFINITION;
    return AXIAL_PUMP_DEFINITION;
  }, [family]);

  const cameraPose: MachineViewerCameraPose = useMemo(() => {
    if (family === 'gear') return { position: [2.2, 1.4, 3.2], target: [0, 0, 0] };
    if (family === 'piston') return { position: [2.6, 1.3, 3.8], target: [0, 0.25, 0] };
    return { position: [2.8, 1.35, 3.3], target: [0, 0.1, 0] };
  }, [family]);

  const buildProcedural = useCallback(() => {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    if (family === 'gear') return buildGearPumpRig({ isDark, liveParamsRef: gearRef });
    if (family === 'piston') return buildPistonPumpRig({ isDark, liveParamsRef: pistonRef });
    return buildAxialPumpRig({ isDark, liveParamsRef: axialRef });
  }, [family]);

  const telemetryContent = (
    <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300 text-[12px]">
      {telemetrySummary}
    </div>
  );

  return (
    <MachineViewer
      definition={definition}
      buildProcedural={buildProcedural}
      sceneKey={`pump-family:${family}`}
      title={definition.labelFr}
      telemetryContent={telemetryContent}
      cameraPose={cameraPose}
      enableExplode
      enableSection
      enablePartsInspector
      height={height}
    />
  );
}
