import { MutableRefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  CENTRIFUGAL_COMPRESSOR_DEFINITION,
  PISTON_COMPRESSOR_DEFINITION,
  SCREW_COMPRESSOR_DEFINITION,
} from '../../../data/machines/catalog';
import type { CompressorType } from '../../../physics/machines/compressors';
import {
  MachineViewer,
  MachineViewerCameraPose,
  MachineViewerHandle,
} from './machine/MachineViewer';
import {
  buildCentrifugalCompressorRig,
  buildPistonCompressorRig,
  buildScrewCompressorRig,
} from './machine/compressorProceduralBuilders';

export interface CompressorLiveViewerParams {
  speedRpm: number;
  pressureRatio: number;
  ringLeakFault: boolean;
  valveLeakFault: boolean;
  isPaused: boolean;
  manualThetaDeg: number;
  slideValveLoadPercent: number;
  rotorClearanceFault: boolean;
  igvAngleDeg: number;
  isSurging: boolean;
}

export interface Compressor3DViewerProps {
  compressorType: CompressorType;
  liveParams: CompressorLiveViewerParams;
  telemetrySummary: string;
  onCrankAngleSample?: (thetaRad: number) => void;
  height?: number;
  viewerActionsRef?: MutableRefObject<MachineViewerHandle | null>;
}

export function Compressor3DViewer({
  compressorType,
  liveParams,
  telemetrySummary,
  onCrankAngleSample,
  height = 420,
  viewerActionsRef,
}: Compressor3DViewerProps) {
  const callbackRef = useRef(onCrankAngleSample);
  callbackRef.current = onCrankAngleSample;

  const pistonParamsRef = useRef({
    speedRpm: liveParams.speedRpm,
    pressureRatio: liveParams.pressureRatio,
    ringLeakFault: liveParams.ringLeakFault,
    valveLeakFault: liveParams.valveLeakFault,
    isPaused: liveParams.isPaused,
    manualThetaDeg: liveParams.manualThetaDeg,
    onCrankAngleSample: (thetaRad: number) => callbackRef.current?.(thetaRad),
  });

  const screwParamsRef = useRef({
    speedRpm: liveParams.speedRpm,
    slideValveLoadPercent: liveParams.slideValveLoadPercent,
    pressureRatio: liveParams.pressureRatio,
    rotorClearanceFault: liveParams.rotorClearanceFault,
  });

  const centrifugalParamsRef = useRef({
    speedRpm: liveParams.speedRpm,
    igvAngleDeg: liveParams.igvAngleDeg,
    pressureRatio: liveParams.pressureRatio,
    isSurging: liveParams.isSurging,
  });

  useEffect(() => {
    pistonParamsRef.current = {
      speedRpm: liveParams.speedRpm,
      pressureRatio: liveParams.pressureRatio,
      ringLeakFault: liveParams.ringLeakFault,
      valveLeakFault: liveParams.valveLeakFault,
      isPaused: liveParams.isPaused,
      manualThetaDeg: liveParams.manualThetaDeg,
      onCrankAngleSample: (thetaRad: number) => callbackRef.current?.(thetaRad),
    };
    screwParamsRef.current = {
      speedRpm: liveParams.speedRpm,
      slideValveLoadPercent: liveParams.slideValveLoadPercent,
      pressureRatio: liveParams.pressureRatio,
      rotorClearanceFault: liveParams.rotorClearanceFault,
    };
    centrifugalParamsRef.current = {
      speedRpm: liveParams.speedRpm,
      igvAngleDeg: liveParams.igvAngleDeg,
      pressureRatio: liveParams.pressureRatio,
      isSurging: liveParams.isSurging,
    };
  }, [liveParams]);

  const definition = useMemo(() => {
    if (compressorType === 'piston') return PISTON_COMPRESSOR_DEFINITION;
    if (compressorType === 'screw') return SCREW_COMPRESSOR_DEFINITION;
    return CENTRIFUGAL_COMPRESSOR_DEFINITION;
  }, [compressorType]);

  const cameraPose: MachineViewerCameraPose = useMemo(() => {
    if (compressorType === 'piston') {
      return { position: [2.75, 1.1, 3.3], target: [0, 0.1, 0] };
    }
    if (compressorType === 'screw') {
      return { position: [2.5, 1.35, 3.1], target: [0, 0, 0] };
    }
    return { position: [2.75, 1.4, 3.2], target: [0.1, 0, 0] };
  }, [compressorType]);

  const buildProcedural = useCallback(() => {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    if (compressorType === 'piston') {
      return buildPistonCompressorRig({ isDark, liveParamsRef: pistonParamsRef });
    }
    if (compressorType === 'screw') {
      return buildScrewCompressorRig({ isDark, liveParamsRef: screwParamsRef });
    }
    return buildCentrifugalCompressorRig({ isDark, liveParamsRef: centrifugalParamsRef });
  }, [compressorType]);

  const telemetryContent = (
    <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300 text-[12px]">
      {telemetrySummary}
    </div>
  );

  return (
    <MachineViewer
      definition={definition}
      buildProcedural={buildProcedural}
      sceneKey={`compressor:${compressorType}`}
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
