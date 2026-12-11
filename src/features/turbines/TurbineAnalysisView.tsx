import { useEffect, useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, HelpCircle, RotateCcw } from 'lucide-react';
import {
  FrancisSpec,
  KaplanSpec,
  PeltonSpec,
  TurbineType,
} from '../../physics/machines/turbines';
import { useCurveRequest } from '../../hooks/useCurveApi';
import { fetchTurbineCurves } from '../../services/curveApi';
import { FluidLabSettings, TpReportRecord } from '../../services/storage/localStore';
import { formatScientific } from '../../physics/units/units';
import { MathText } from '../../components/scientific/MathFormula';
import {
  LazyTurbine3DViewer,
  MachineViewerHandle,
} from '../../components/scientific/three/LazyThreeViewers';
import { buildTurbineTechnicalReport } from '../laboratory/tpReportHelpers';
import { TurbineControlsPanel } from './TurbineControlsPanel';
import { TurbineVelocityTriangleCard } from './TurbineVelocityTriangleCard';
import { TurbineChartsPanel } from './TurbineChartsPanel';
import { TurbineSelectorPanel } from './TurbineSelectorPanel';
import { MicroHydroPanel } from './MicroHydroPanel';

interface TurbineAnalysisViewProps {
  settings: FluidLabSettings;
  onOpenHelp: () => void;
  requestedTurbineType?: TurbineType | null;
  onClearRequestedTurbineType?: () => void;
  onSendToReport?: (draft: TpReportRecord) => void;
}

const DEFAULT_PELTON: PeltonSpec = {
  headNetM: 340,
  conduitLossM: 22,
  wheelDiameterMm: 1400,
  nozzleMaxDiameterMm: 120,
  jetCount: 2,
  needleOpeningPercent: 80,
  deflectorCutPercent: 0,
  speedRpm: 500,
  nozzleVelocityCoeffCv: 0.985,
  bucketExitAngleDeg: 173, // Grévesse pp. 163–164 : alpha = 180 - 173 = 7 deg (5..10 deg)
  bucketFrictionCoeff: 0.92,
  mechanicalEfficiencyPercent: 98, // Grévesse p. 158 : eta_m ~ 0,98
  fluidDensityKgM3: 998.2,
};

const DEFAULT_FRANCIS: FrancisSpec = {
  headNetM: 85,
  conduitLossM: 4.5,
  runnerInletDiameterMm: 1450,
  runnerOutletRatio: 0.78,
  distributorHeightRatio: 0.24,
  guideVaneOpeningPercent: 82,
  speedRpm: 375,
  mechanicalEfficiencyPercent: 98,
  suctionHeightM: 1.5,
  draftTubeAreaRatio: 1.5,
  fluidDensityKgM3: 998.2,
  pAtmKpa: 101.325,
  vaporPressureKpa: 2.34,
};

const DEFAULT_KAPLAN: KaplanSpec = {
  headNetM: 16,
  conduitLossM: 0.8,
  runnerDiameterMm: 2400,
  hubRatio: 0.42,
  guideVaneOpeningPercent: 78,
  bladePitchDeg: 24,
  conjugateCamEnabled: true,
  speedRpm: 187.5,
  mechanicalEfficiencyPercent: 98,
  suctionHeightM: -1.2,
  fluidDensityKgM3: 998.2,
  pAtmKpa: 101.325,
  vaporPressureKpa: 2.34,
};

export function TurbineAnalysisView({
  settings,
  onOpenHelp,
  requestedTurbineType,
  onClearRequestedTurbineType,
  onSendToReport,
}: TurbineAnalysisViewProps) {
  const viewerRef = useRef<MachineViewerHandle | null>(null);
  const [turbineType, setTurbineType] = useState<TurbineType>(requestedTurbineType ?? 'francis');
  const [peltonSpec, setPeltonSpec] = useState<PeltonSpec>(DEFAULT_PELTON);
  const [francisSpec, setFrancisSpec] = useState<FrancisSpec>(DEFAULT_FRANCIS);
  const [kaplanSpec, setKaplanSpec] = useState<KaplanSpec>(DEFAULT_KAPLAN);

  useEffect(() => {
    if (requestedTurbineType) {
      setTurbineType(requestedTurbineType);
      onClearRequestedTurbineType?.();
    }
  }, [requestedTurbineType, onClearRequestedTurbineType]);

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const activeSpec =
    turbineType === 'pelton'
      ? peltonSpec
      : turbineType === 'francis'
        ? francisSpec
        : kaplanSpec;

  const turbineReq = useCurveRequest(
    (signal) =>
      fetchTurbineCurves(
        turbineType,
        activeSpec as unknown as Record<string, unknown>,
        settings.gravity,
        signal
      ),
    [turbineType, activeSpec, settings.gravity],
    { debounceMs: 180 }
  );

  const activeMetrics =
    turbineReq.data && turbineReq.data.type === turbineType ? turbineReq.data : null;

  const liveParams = useMemo(
    () => ({
      speedRpm: activeMetrics?.speedRpm ?? activeSpec.speedRpm,
      openingPercent:
        turbineType === 'pelton'
          ? peltonSpec.needleOpeningPercent
          : turbineType === 'francis'
            ? francisSpec.guideVaneOpeningPercent
            : kaplanSpec.guideVaneOpeningPercent,
      headNetM: activeMetrics?.headNetM ?? activeSpec.headNetM,
      bladePitchDeg:
        turbineType === 'kaplan'
          ? (activeMetrics?.triangle.beta2Deg ?? kaplanSpec.bladePitchDeg)
          : 22,
      deflectorCutPercent: turbineType === 'pelton' ? peltonSpec.deflectorCutPercent : 0,
      cavitationRisk: activeMetrics ? !activeMetrics.cavitationSafe : false,
      u1Ms: activeMetrics?.triangle.u1Ms ?? 20,
      c1Ms: activeMetrics?.triangle.c1Ms ?? 40,
    }),
    [activeMetrics, activeSpec, turbineType, peltonSpec, francisSpec, kaplanSpec]
  );

  const telemetrySummary = activeMetrics
    ? `Q_v = ${fmt(activeMetrics.qM3s, 2)} m³/s | H_n = ${fmt(activeMetrics.headNetM, 1)} m | P_u = ${fmt(activeMetrics.shaftPowerKw, 0)} kW | η_g = ${fmt(activeMetrics.efficiencyPercent, 1)} %`
    : `H_n = ${fmt(activeSpec.headNetM, 1)} m | n = ${fmt(activeSpec.speedRpm, 0)} tr/min`;

  const handleResetActive = () => {
    if (turbineType === 'pelton') setPeltonSpec(DEFAULT_PELTON);
    else if (turbineType === 'francis') setFrancisSpec(DEFAULT_FRANCIS);
    else setKaplanSpec(DEFAULT_KAPLAN);
  };

  const handleApplySelection = (
    type: TurbineType,
    headNetM: number,
    _targetFlowM3s: number,
    speedRpm: number
  ) => {
    setTurbineType(type);
    if (type === 'pelton') setPeltonSpec((prev) => ({ ...prev, headNetM, speedRpm }));
    else if (type === 'francis') setFrancisSpec((prev) => ({ ...prev, headNetM, speedRpm }));
    else setKaplanSpec((prev) => ({ ...prev, headNetM, speedRpm }));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--label)]">
            Turbines hydrauliques 3D &amp; Euler
          </h1>
          <p className="text-sm text-[var(--label-2)] mt-1">
            Pelton, Francis, Kaplan &amp; micro-centrales selon Grévesse (pp. 146–191) — coupes 3D animées, cascade H/H_n/H_u, diffuseur et choix par n_s.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
                const draft = buildTurbineTechnicalReport(turbineType, activeMetrics, settings, {
                  assembled,
                  exploded,
                });
                onSendToReport(draft);
              }}
              className="press min-h-[40px] px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-xs font-medium text-[var(--label)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--tint)]" />
              <span>Rapport PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetActive}
            className="press min-h-[40px] px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-xs font-medium text-[var(--label)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Point nominal</span>
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="press min-h-[40px] px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-xs font-medium text-[var(--label)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[var(--tint)]" />
            <span>Aide méthodes</span>
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Type de turbine">
        {[
          { id: 'pelton' as const, title: 'Pelton (action, jet libre)', badge: 'H > 300 m | n_s ∈ [2 ; 62]' },
          { id: 'francis' as const, title: 'Francis (réaction mixte)', badge: '20 < H < 300 m | n_s ∈ [50 ; 800]' },
          { id: 'kaplan' as const, title: 'Kaplan (axiale double réglage)', badge: 'H < 20 m | n_s ≥ 500' },
        ].map((tab) => {
          const active = turbineType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTurbineType(tab.id)}
              className={`press min-h-[44px] px-4 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)] shadow-sm'
                  : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
              }`}
            >
              <div className="text-sm font-semibold">{tab.title}</div>
              <div className="text-[11px] opacity-80">{tab.badge}</div>
            </button>
          );
        })}
      </div>

      {(turbineReq.error || turbineReq.loading) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-[14px] border border-amber-300/70 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200">
          <span>
            {turbineReq.error || 'Calcul des courbes et triangles de vitesses via le moteur scientifique Python…'}
          </span>
          {turbineReq.error && (
            <button
              type="button"
              onClick={turbineReq.retry}
              className="px-2.5 py-1 rounded border border-amber-400 dark:border-amber-600 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <div className="text-xs text-[var(--label-2)]">Débit turbiné Q_v</div>
          <div className="text-xl font-mono font-bold text-[var(--water)] mt-1">
            {activeMetrics ? `${fmt(activeMetrics.qM3s, 2)} m³/s` : '—'}
          </div>
          <div className="text-[11px] text-[var(--label-2)] mt-0.5">
            Max nominal : {activeMetrics ? `${fmt(activeMetrics.qMaxM3s, 2)} m³/s` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <div className="text-xs text-[var(--label-2)]">Puissance utile P_u</div>
          <div className="text-xl font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-1">
            {!activeMetrics
              ? '—'
              : activeMetrics.shaftPowerKw >= 1000
                ? `${fmt(activeMetrics.shaftPowerKw / 1000, 2)} MW`
                : `${fmt(activeMetrics.shaftPowerKw, 1)} kW`}
          </div>
          <div className="text-[11px] text-[var(--label-2)] mt-0.5">
            Couple M : {activeMetrics ? `${fmt(activeMetrics.torqueNm / 1000, 2)} kN·m` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <div className="text-xs text-[var(--label-2)]">Rendement global η_g</div>
          <div className="text-xl font-mono font-bold text-[var(--label)] mt-1">
            {activeMetrics ? `${fmt(activeMetrics.efficiencyPercent, 1)} %` : '—'}
          </div>
          <div className="text-[11px] text-[var(--label-2)] mt-0.5">
            H_u = {activeMetrics ? `${fmt(activeMetrics.usefulHeadM, 1)} m` : '—'} / H_n ={' '}
            {fmt(activeSpec.headNetM, 1)} m
          </div>
        </div>
        <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
          <div className="text-xs text-[var(--label-2)]">
            <MathText text="Vitesse spécifique $n_q$ / $n_s$" />
          </div>
          <div className="text-xl font-mono font-bold text-[var(--tint)] mt-1">
            {activeMetrics
              ? `${fmt(activeMetrics.nqMetric, 1)} / ${fmt(activeMetrics.nsKwMetric, 0)}`
              : '—'}
          </div>
          <div className="text-[11px] text-[var(--label-2)] mt-0.5">
            U/c₁ ={' '}
            {activeMetrics
              ? fmt(activeMetrics.triangle.u1Ms / Math.max(0.01, activeMetrics.triangle.c1Ms), 2)
              : '—'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4">
          <TurbineControlsPanel
            turbineType={turbineType}
            peltonSpec={peltonSpec}
            francisSpec={francisSpec}
            kaplanSpec={kaplanSpec}
            activeMetrics={activeMetrics}
            settings={settings}
            onChangePelton={setPeltonSpec}
            onChangeFrancis={setFrancisSpec}
            onChangeKaplan={setKaplanSpec}
          />
        </div>
        <div className="lg:col-span-8">
          <LazyTurbine3DViewer
            turbineType={turbineType}
            liveParams={liveParams}
            telemetrySummary={telemetrySummary}
            height={440}
            viewerActionsRef={viewerRef}
          />
        </div>
      </div>

      {activeMetrics && (
        <>
          <TurbineVelocityTriangleCard metrics={activeMetrics} settings={settings} />
          <TurbineChartsPanel
            metrics={activeMetrics}
            settings={settings}
            loading={turbineReq.loading}
            error={turbineReq.error}
            onRetry={turbineReq.retry}
          />
        </>
      )}
      <TurbineSelectorPanel settings={settings} onApplySelection={handleApplySelection} />
      <MicroHydroPanel settings={settings} />
    </div>
  );
}
