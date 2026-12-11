import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, HelpCircle } from 'lucide-react';
import {
  CentrifugalCompressorSpec,
  CompressorType,
  evaluatePistonCyclePoint,
  PistonCompressorSpec,
  ScrewCompressorSpec,
} from '../../physics/machines/compressors';
import { useCurveRequest } from '../../hooks/useCurveApi';
import { fetchCompressorCurves } from '../../services/curveApi';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings, TpReportRecord } from '../../services/storage/localStore';
import { MathFormula } from '../../components/scientific/MathFormula';
import {
  LazyCompressor3DViewer,
  MachineViewerHandle,
} from '../../components/scientific/three/LazyThreeViewers';
import { buildCompressorTechnicalReport } from '../laboratory/tpReportHelpers';
import { CompressorControlsPanel } from './CompressorControlsPanel';
import { CompressorThermoCharts } from './CompressorThermoCharts';

interface CompressorAnalysisViewProps {
  settings: FluidLabSettings;
  onOpenHelp: () => void;
  requestedCompressorType?: CompressorType | null;
  onClearRequestedCompressorType?: () => void;
  onSendToReport?: (draft: TpReportRecord) => void;
}

const DEFAULT_PISTON: PistonCompressorSpec = {
  gasId: 'air',
  p1Bar: 1.0,
  p2Bar: 6.0,
  t1Celsius: 20,
  polytropicExponentN: 1.32,
  stagesCount: 1,
  intercoolerEffectiveness: 0.9,
  mechanicalEfficiencyPercent: 93,
  boreMm: 110,
  strokeMm: 95,
  cylindersCount: 2,
  clearanceRatio: 0.06,
  speedRpm: 950,
  ringLeakFault: false,
  valveLeakFault: false,
};

const DEFAULT_SCREW: ScrewCompressorSpec = {
  gasId: 'air',
  p1Bar: 1.0,
  p2Bar: 7.5,
  t1Celsius: 20,
  polytropicExponentN: 1.25,
  stagesCount: 1,
  intercoolerEffectiveness: 0.92,
  mechanicalEfficiencyPercent: 94,
  displacementLPerRev: 1.45,
  speedRpm: 3000,
  builtInVolumeRatioVi: 3.6,
  slideValveLoadPercent: 100,
  rotorClearanceFault: false,
};

const DEFAULT_CENTRIFUGAL: CentrifugalCompressorSpec = {
  gasId: 'air',
  p1Bar: 1.013,
  p2Bar: 2.8,
  t1Celsius: 15,
  polytropicExponentN: 1.45,
  stagesCount: 1,
  intercoolerEffectiveness: 0.9,
  mechanicalEfficiencyPercent: 96,
  impellerDiameterMm: 320,
  nominalSpeedRpm: 14500,
  speedRpm: 14500,
  nominalCorrectedFlowM3h: 4200,
  actualInletFlowM3h: 4100,
  igvAngleDeg: 0,
  nominalStageRatio: 2.6,
  surgeDemoForce: false,
};

export function CompressorAnalysisView({
  settings,
  onOpenHelp,
  requestedCompressorType,
  onClearRequestedCompressorType,
  onSendToReport,
}: CompressorAnalysisViewProps) {
  const viewerRef = useRef<MachineViewerHandle | null>(null);
  const [compressorType, setCompressorType] = useState<CompressorType>(
    requestedCompressorType ?? 'piston'
  );
  const [pistonSpec, setPistonSpec] = useState<PistonCompressorSpec>(DEFAULT_PISTON);
  const [screwSpec, setScrewSpec] = useState<ScrewCompressorSpec>(DEFAULT_SCREW);
  const [centrifugalSpec, setCentrifugalSpec] =
    useState<CentrifugalCompressorSpec>(DEFAULT_CENTRIFUGAL);

  useEffect(() => {
    if (requestedCompressorType) {
      setCompressorType(requestedCompressorType);
      onClearRequestedCompressorType?.();
    }
  }, [requestedCompressorType, onClearRequestedCompressorType]);

  const [cyclePaused, setCyclePaused] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const [manualThetaDeg, setManualThetaDeg] = useState<number>(210);
  const [crankThetaRad, setCrankThetaRad] = useState<number>((210 * Math.PI) / 180);

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const activeSpec =
    compressorType === 'piston'
      ? pistonSpec
      : compressorType === 'screw'
        ? screwSpec
        : centrifugalSpec;

  const compressorReq = useCurveRequest(
    (signal) =>
      fetchCompressorCurves(
        compressorType,
        activeSpec as unknown as Record<string, unknown>,
        signal
      ),
    [compressorType, activeSpec],
    { debounceMs: 180 }
  );

  const activeMetrics =
    compressorReq.data && compressorReq.data.type === compressorType ? compressorReq.data : null;

  useEffect(() => {
    if (cyclePaused) {
      setCrankThetaRad((manualThetaDeg * Math.PI) / 180);
    }
  }, [cyclePaused, manualThetaDeg]);

  const handleCrankAngleSample = useCallback((thetaRad: number) => {
    setCrankThetaRad(thetaRad);
  }, []);

  const activeCyclePoint = useMemo(() => {
    if (compressorType !== 'piston') return null;
    return evaluatePistonCyclePoint(pistonSpec, crankThetaRad);
  }, [compressorType, pistonSpec, crankThetaRad]);

  const liveViewerParams = useMemo(
    () => ({
      speedRpm: activeMetrics?.speedRpm ?? activeSpec.speedRpm,
      pressureRatio:
        activeMetrics?.pressureRatioPerStage ??
        Math.pow(
          Math.max(1.01, activeSpec.p2Bar / Math.max(0.1, activeSpec.p1Bar)),
          1 / Math.max(1, activeSpec.stagesCount)
        ),
      ringLeakFault: pistonSpec.ringLeakFault,
      valveLeakFault: pistonSpec.valveLeakFault,
      isPaused: cyclePaused,
      manualThetaDeg,
      slideValveLoadPercent: screwSpec.slideValveLoadPercent,
      rotorClearanceFault: screwSpec.rotorClearanceFault,
      igvAngleDeg: centrifugalSpec.igvAngleDeg,
      isSurging: activeMetrics?.centrifugalMap?.regimeStatus === 'surge',
    }),
    [
      activeMetrics,
      activeSpec,
      pistonSpec.ringLeakFault,
      pistonSpec.valveLeakFault,
      cyclePaused,
      manualThetaDeg,
      screwSpec.slideValveLoadPercent,
      screwSpec.rotorClearanceFault,
      centrifugalSpec.igvAngleDeg,
    ]
  );

  const handleReset = () => {
    setPistonSpec(DEFAULT_PISTON);
    setScrewSpec(DEFAULT_SCREW);
    setCentrifugalSpec(DEFAULT_CENTRIFUGAL);
    setManualThetaDeg(210);
  };

  const telemetrySummary = activeMetrics
    ? `r = ${fmt(activeMetrics.pressureRatioTotal, 2)} | T₂ = ${fmt(
        activeMetrics.t2ActualStageK - 273.15,
        1
      )} °C | Q₁ = ${fmt(activeMetrics.suctionFlowM3h, 1)} m³/h | P_arbre = ${fmt(
        activeMetrics.energyBalance.shaftPowerKw,
        2
      )} kW`
    : `N = ${fmt(activeSpec.speedRpm, 0)} tr/min | p₁ = ${fmt(activeSpec.p1Bar, 2)} bar`;

  const eb = activeMetrics?.energyBalance ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Compresseurs & Thermodynamique des gaz
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Piston à espace mort, double vis à rapport interne V_i, centrifuge à carte de pompage et bilans isentropique / polytropique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {onSendToReport && (
            <button
              type="button"
              disabled={!activeMetrics}
              onClick={() => {
                if (!activeMetrics) return;
                const assembled = viewerRef.current?.captureSnapshot({
                  explodeFactor: 0,
                  includeHotspots: false,
                });
                const exploded = viewerRef.current?.captureSnapshot({
                  explodeFactor: 0.85,
                  includeHotspots: true,
                });
                const draft = buildCompressorTechnicalReport(
                  compressorType,
                  activeMetrics,
                  settings,
                  { assembled, exploded }
                );
                onSendToReport(draft);
              }}
              className="press min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--separator)] bg-[var(--surface)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4 text-[var(--tint)]" />
              <span>Rapport PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenHelp}
            className="press min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--separator)] bg-[var(--surface)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[var(--tint)]" />
            <span>Guide machines</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <CompressorControlsPanel
        compressorType={compressorType}
        onSelectType={setCompressorType}
        pistonSpec={pistonSpec}
        screwSpec={screwSpec}
        centrifugalSpec={centrifugalSpec}
        onChangePiston={setPistonSpec}
        onChangeScrew={setScrewSpec}
        onChangeCentrifugal={setCentrifugalSpec}
        cyclePaused={cyclePaused}
        onTogglePause={() => setCyclePaused((v) => !v)}
        manualThetaDeg={manualThetaDeg}
        onChangeManualThetaDeg={setManualThetaDeg}
        onResetDefaults={handleReset}
      />

      {(compressorReq.error || compressorReq.loading) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-amber-300/70 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200">
          <span>
            {compressorReq.error || 'Calcul des diagrammes P–V / T–s via le moteur scientifique Python…'}
          </span>
          {compressorReq.error && (
            <button
              type="button"
              onClick={compressorReq.retry}
              className="px-2.5 py-1 rounded border border-amber-400 dark:border-amber-600 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      {/* Warnings */}
      {activeMetrics && activeMetrics.warnings.length > 0 && (
        <div className="space-y-2">
          {activeMetrics.warnings.map((w, idx) => (
            <div
              key={idx}
              role="alert"
              className="flex items-start gap-2.5 px-4 py-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 text-xs sm:text-sm"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* 3D + KPIs Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7">
          <LazyCompressor3DViewer
            compressorType={compressorType}
            liveParams={liveViewerParams}
            telemetrySummary={telemetrySummary}
            onCrankAngleSample={handleCrankAngleSample}
            height={440}
            viewerActionsRef={viewerRef}
          />
        </div>

        <div className="xl:col-span-5 space-y-4">
          {/* Primary KPI Matrix */}
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Grandeurs thermodynamiques (
              {activeMetrics
                ? `${activeMetrics.gas.gas.formula}, γ = ${activeMetrics.gas.gamma.toFixed(3)}`
                : activeSpec.gasId}
              )
            </h2>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-[var(--separator)]">
                <div className="text-[11px] font-sans text-slate-500">Rapport de pression r</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {activeMetrics ? fmt(activeMetrics.pressureRatioTotal, 2) : '—'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Par étage : {activeMetrics ? fmt(activeMetrics.pressureRatioPerStage, 2) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-[var(--separator)]">
                <div className="text-[11px] font-sans text-slate-500">Température refoulement T₂</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {activeMetrics ? `${fmt(activeMetrics.t2ActualStageK - 273.15, 1)} °C` : '—'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Isen. T₂s : {activeMetrics ? `${fmt(activeMetrics.t2IsentropicStageK - 273.15, 1)} °C` : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-[var(--separator)]">
                <div className="text-[11px] font-sans text-slate-500">Débit aspiré Q₁ / ṁ</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {activeMetrics ? `${fmt(activeMetrics.suctionFlowM3h, 1)} m³/h` : '—'}
                </div>
                <div className="text-[11px] text-slate-500">
                  ṁ = {activeMetrics ? `${fmt(activeMetrics.massFlowKgS, 4)} kg/s` : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-[var(--separator)]">
                <div className="text-[11px] font-sans text-slate-500">Rendements η_v / η_s</div>
                <div className="text-lg font-bold text-sky-600 dark:text-sky-400">
                  {activeMetrics
                    ? `${fmt(activeMetrics.volumetricEfficiencyPct, 1)} % / ${fmt(activeMetrics.isentropicEfficiencyPct, 1)} %`
                    : '—'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Couple : {activeMetrics ? `${fmt(activeMetrics.shaftTorqueNm, 1)} N·m` : '—'}
                </div>
              </div>
            </div>

            {activeMetrics && activeMetrics.intercoolingSavingPercent > 0.2 && (
              <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 font-mono tabular-nums">
                Gain d’étagement refroidi ({compressorType === 'piston' ? pistonSpec.stagesCount : compressorType === 'screw' ? screwSpec.stagesCount : centrifugalSpec.stagesCount} étages) : −
                {fmt(activeMetrics.intercoolingSavingPercent, 1)} % sur le travail isentropique (r_ét = r^(1/N))
              </div>
            )}
          </div>

          {/* Closed First-Law Energy Balance */}
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bilan énergétique fermé (1er Principe)
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Δ = {eb ? `${eb.energyBalanceResidualKw.toExponential(1)} kW` : '—'}
              </span>
            </div>

            <div className="divide-y divide-[var(--separator)] text-xs font-mono tabular-nums">
              <div className="py-1.5 flex justify-between">
                <span className="font-sans text-slate-600 dark:text-slate-300">
                  Puissance isentropique de référence P_s
                </span>
                <span className="font-semibold">{eb ? `${fmt(eb.isentropicPowerKw, 2)} kW` : '—'}</span>
              </div>
              <div className="py-1.5 flex justify-between">
                <span className="font-sans text-slate-600 dark:text-slate-300">
                  Variation d’enthalpie utile ΔḢ_gaz
                </span>
                <span className="font-semibold">{eb ? `${fmt(eb.enthalpyRiseKw, 2)} kW` : '—'}</span>
              </div>
              <div className="py-1.5 flex justify-between">
                <span className="font-sans text-slate-600 dark:text-slate-300">
                  Chaleur évacuée (parois + échangeurs) Q̇_rejet
                </span>
                <span className="font-semibold">{eb ? `${fmt(eb.heatRejectedKw, 2)} kW` : '—'}</span>
              </div>
              <div className="py-1.5 flex justify-between">
                <span className="font-sans text-slate-600 dark:text-slate-300">
                  Pertes mécaniques paliers/segments P_méca
                </span>
                <span className="font-semibold">{eb ? `${fmt(eb.mechanicalLossesKw, 2)} kW` : '—'}</span>
              </div>
              <div className="pt-2 flex justify-between text-sm font-bold text-slate-900 dark:text-white">
                <span className="font-sans">Puissance totale sur l’arbre P_arbre</span>
                <span>{eb ? `${fmt(eb.shaftPowerKw, 2)} kW` : '—'}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--separator)] overflow-x-auto">
              <MathFormula
                block
                latex="P_{\text{arbre}} = \dot{m}\,c_p(T_{2,\text{final}}-T_1) + \dot{Q}_{\text{rejet}} + P_{\text{méca}}, \quad w_s = c_p T_1 \left(r^{\frac{\gamma-1}{\gamma}}-1\right)"
              />
            </div>
          </div>
        </div>
      </div>

      {/* P-V, T-s & Centrifugal Map */}
      {activeMetrics && (
        <CompressorThermoCharts
          metrics={activeMetrics}
          activeCyclePoint={activeCyclePoint}
          useFrenchComma={settings.useFrenchComma}
        />
      )}
    </div>
  );
}
