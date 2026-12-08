import { MutableRefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  FRANCIS_TURBINE_DEFINITION,
  KAPLAN_TURBINE_DEFINITION,
  PELTON_TURBINE_DEFINITION,
} from '../../../data/machines/catalog';
import type { TurbineType } from '../../../physics/machines/turbines';
import {
  MachineViewer,
  MachineViewerCameraPose,
  MachineViewerHandle,
} from './machine/MachineViewer';
import {
  buildFrancisTurbineRig,
  buildKaplanTurbineRig,
  buildPeltonTurbineRig,
  TurbineLiveParams,
} from './machine/turbineProceduralBuilders';

export interface Turbine3DViewerProps {
  turbineType: TurbineType;
  liveParams: TurbineLiveParams;
  telemetrySummary: string;
  height?: number;
  viewerActionsRef?: MutableRefObject<MachineViewerHandle | null>;
}

export function Turbine3DViewer({
  turbineType,
  liveParams,
  telemetrySummary,
  height = 420,
  viewerActionsRef,
}: Turbine3DViewerProps) {
  const paramsRef = useRef<TurbineLiveParams>(liveParams);

  useEffect(() => {
    paramsRef.current = liveParams;
  }, [liveParams]);

  const definition = useMemo(() => {
    if (turbineType === 'pelton') return PELTON_TURBINE_DEFINITION;
    if (turbineType === 'francis') return FRANCIS_TURBINE_DEFINITION;
    return KAPLAN_TURBINE_DEFINITION;
  }, [turbineType]);

  const cameraPose: MachineViewerCameraPose = useMemo(() => {
    if (turbineType === 'pelton') return { position: [2.4, 1.3, 3.6], target: [-0.2, -0.25, 0] };
    return { position: [2.9, 1.75, 3.4], target: [0.1, 0.0, 0] };
  }, [turbineType]);

  const buildProcedural = useCallback(() => {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    if (turbineType === 'pelton') return buildPeltonTurbineRig({ isDark, liveParamsRef: paramsRef });
    if (turbineType === 'francis') return buildFrancisTurbineRig({ isDark, liveParamsRef: paramsRef });
    return buildKaplanTurbineRig({ isDark, liveParamsRef: paramsRef });
  }, [turbineType]);

  const telemetryContent = (
    <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300 text-[12px]">
      {telemetrySummary}
    </div>
  );

  return (
    <MachineViewer
      definition={definition}
      buildProcedural={buildProcedural}
      sceneKey={`turbine:${turbineType}`}
      title={definition.labelFr}
      telemetryContent={telemetryContent}
      cameraPose={cameraPose}
      enableExplode
      enableSection
      enablePartsInspector
      height={height}
      viewerActionsRef={viewerActionsRef}
    />
  );
}
