import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CENTRIFUGAL_PUMP_DEFINITION } from '../../../data/machines/catalog';
import { detectSoftwareGl } from './threeUtils';
import {
  MachineViewer,
  MachineViewerCameraPose,
  MachineViewerHandle,
} from './machine/MachineViewer';
import {
  buildPumpProceduralRig,
  Pump3DMode,
  PumpLiveParams,
} from './machine/pumpProceduralBuilder';

export type { Pump3DMode } from './machine/pumpProceduralBuilder';

export interface Pump3DViewerProps {
  mode: Pump3DMode;
  onChangeMode?: (mode: Pump3DMode) => void;
  pumpName: string;
  ratedRpm: number | null;
  impellerDiameterMm: number | null;
  qDisplay: number | null;
  qUnit: string;
  hOpM: number | null;
  npshaM: number;
  npshrM: number | null;
  combineMode?: 'series' | 'parallel';
  onChangeCombineMode?: (m: 'series' | 'parallel') => void;
  secondPumpName?: string;
  diameterRatio?: number;
  wearRingWearPercent?: number;
  airIngressPercent?: number;
  useFrenchComma?: boolean;
  height?: number;
  viewerActionsRef?: MutableRefObject<MachineViewerHandle | null>;
}

const MODE_OPTIONS: Array<{ id: Pump3DMode; label: string }> = [
  { id: 'cutaway', label: 'Pompe écorchée 3D' },
  { id: 'cavitation', label: 'Cavitation aspiration' },
  { id: 'series_parallel', label: 'Banc Série / Parallèle' },
];

export function Pump3DViewer({
  mode,
  onChangeMode,
  pumpName,
  ratedRpm,
  impellerDiameterMm,
  qDisplay,
  qUnit,
  hOpM,
  npshaM,
  npshrM,
  combineMode = 'parallel',
  onChangeCombineMode,
  secondPumpName,
  diameterRatio = 1,
  wearRingWearPercent = 0,
  airIngressPercent = 0,
  useFrenchComma = true,
  height = 410,
  viewerActionsRef,
}: Pump3DViewerProps) {
  const [localMode, setLocalMode] = useState<Pump3DMode>(mode);

  useEffect(() => {
    setLocalMode(mode);
  }, [mode]);

  const activeMode = onChangeMode ? mode : localMode;
  const setActiveMode = (next: Pump3DMode) => {
    if (onChangeMode) onChangeMode(next);
    else setLocalMode(next);
  };

  const liveParamsRef = useRef<PumpLiveParams>({
    activeMode,
    ratedRpm: ratedRpm && ratedRpm > 0 ? ratedRpm : 1450,
    qDisplay: qDisplay && qDisplay > 0 ? qDisplay : 45,
    npshaM,
    npshrM,
    combineMode,
    diameterRatio,
    wearRingWearPercent,
    airIngressPercent,
  });

  useEffect(() => {
    liveParamsRef.current = {
      activeMode,
      ratedRpm: ratedRpm && ratedRpm > 0 ? ratedRpm : 1450,
      qDisplay: qDisplay && qDisplay > 0 ? qDisplay : 45,
      npshaM,
      npshrM,
      combineMode,
      diameterRatio,
      wearRingWearPercent,
      airIngressPercent,
    };
  }, [
    activeMode,
    ratedRpm,
    qDisplay,
    npshaM,
    npshrM,
    combineMode,
    diameterRatio,
    wearRingWearPercent,
    airIngressPercent,
  ]);

  const fmt = (val: number | null, d = 2) => {
    if (val === null || !Number.isFinite(val)) return '—';
    const s = val.toFixed(d);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  const marginM = npshrM !== null ? npshaM - npshrM : null;
  const cavitationStatus = useMemo(() => {
    if (marginM === null) {
      return { label: 'NPSHr non fourni', tone: 'text-slate-600 dark:text-slate-300' };
    }
    if (marginM < 0) {
      return { label: 'Cavitation sévère (NPSHa < NPSHr)', tone: 'text-rose-600 dark:text-rose-400' };
    }
    if (marginM < 0.5) {
      return { label: 'Marge insuffisante (< 0,5 m)', tone: 'text-amber-600 dark:text-amber-400' };
    }
    return { label: 'Régime sain (sans cavitation)', tone: 'text-emerald-600 dark:text-emerald-400' };
  }, [marginM]);

  const cameraPose: MachineViewerCameraPose = useMemo(() => {
    if (activeMode === 'series_parallel') {
      return { position: [0.4, 3.8, 7.8], target: [0, 0.25, 0] };
    }
    if (activeMode === 'cavitation') {
      return { position: [2.9, 1.8, 3.6], target: [0, 0.25, 0] };
    }
    return { position: [3.4, 2.2, 4.1], target: [0, 0.25, 0] };
  }, [activeMode]);

  const buildProcedural = useCallback(() => {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const isSoftwareGl = detectSoftwareGl();
    return buildPumpProceduralRig({
      mode: activeMode,
      combineMode,
      isDark,
      isSoftwareGl,
      liveParamsRef,
    });
  }, [activeMode, combineMode]);

  const isSinglePumpMode = activeMode !== 'series_parallel';
  const sceneKey = `${activeMode}:${activeMode === 'series_parallel' ? combineMode : 'single'}`;

  const headerLeft = (
    <div className="flex flex-wrap items-center gap-1.5">
      {MODE_OPTIONS.map((m) => {
        const active = activeMode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setActiveMode(m.id)}
            className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              active
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
            }`}
          >
            {m.label}
          </button>
        );
      })}

      {activeMode === 'series_parallel' && onChangeCombineMode && (
        <div className="flex items-center gap-1 ml-1 pl-2 border-l border-slate-200 dark:border-slate-700">
          {(['series', 'parallel'] as const).map((cm) => (
            <button
              key={cm}
              type="button"
              onClick={() => onChangeCombineMode(cm)}
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                combineMode === cm
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {cm === 'series' ? 'Série (H_A + H_B)' : 'Parallèle (Q_A + Q_B)'}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const telemetryContent = (
    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums text-slate-700 dark:text-slate-300">
      <span>N = {fmt(ratedRpm, 0)} tr/min</span>
      <span>D = {fmt(impellerDiameterMm, 0)} mm</span>
      <span>
        Q = {fmt(qDisplay, 1)} {qUnit}
      </span>
      <span>H = {fmt(hOpM, 1)} m</span>
      {wearRingWearPercent > 0 && (
        <span className="font-sans font-semibold text-amber-600 dark:text-amber-400">
          Usure bagues : {fmt(wearRingWearPercent, 0)} %
        </span>
      )}
      {airIngressPercent > 0 && (
        <span className="font-sans font-semibold text-rose-600 dark:text-rose-400">
          Entrée d’air : {fmt(airIngressPercent, 0)} %
        </span>
      )}
      {activeMode === 'cavitation' && (
        <span className={`font-sans font-semibold ${cavitationStatus.tone}`}>
          {cavitationStatus.label} (NPSHa={fmt(npshaM, 2)} m · NPSHr={fmt(npshrM, 2)} m)
        </span>
      )}
    </div>
  );

  const viewerTitle =
    activeMode === 'series_parallel' && secondPumpName
      ? `${pumpName} + ${secondPumpName}`
      : pumpName;

  return (
    <MachineViewer
      definition={CENTRIFUGAL_PUMP_DEFINITION}
      buildProcedural={buildProcedural}
      sceneKey={sceneKey}
      title={viewerTitle}
      headerLeft={headerLeft}
      telemetryContent={telemetryContent}
      cameraPose={cameraPose}
      enableExplode={isSinglePumpMode}
      enableSection={isSinglePumpMode}
      enablePartsInspector={isSinglePumpMode}
      height={height}
      viewerActionsRef={viewerActionsRef}
    />
  );
}
