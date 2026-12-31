import { HydraulicProfileChart } from '../../components/scientific/HydraulicProfileChart';
import {
  BernoulliSchematic,
  HydrostaticsSchematic,
} from '../../components/scientific/HydraulicSchematics';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { MoodyDiagram } from '../../components/scientific/MoodyDiagram';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { LazyFluidFlow3DViewer } from '../../components/scientific/three/LazyThreeViewers';
import {
  FlowGeometryType,
  HydraulicProfileSummary,
} from '../../physics/fluids/customFluid';
import { CalculationOutput, EngineResult } from '../../physics/types';
import { FluidLabSettings } from '../../services/storage/localStore';
import { LabExperimentId } from './virtualLabData';

interface VirtualLabStageProps {
  activeExperiment: LabExperimentId;
  fluid: {
    name: string;
    category: 'liquide' | 'gaz';
    density: number;
    dynamicViscosity: number;
    colorHex: string;
    opacity: number;
  };
  settings: FluidLabSettings;
  fmt: (val: number, d?: number) => string;
  // Pipe flow
  flowGeometry: FlowGeometryType;
  onChangeFlowGeometry: (g: FlowGeometryType) => void;
  pipeD: number;
  pipeSecondaryD: number;
  pipeL: number;
  pipeQ: number;
  activeRoughnessMm: number;
  pipeResult: EngineResult<CalculationOutput>;
  pipeProfileSummary: HydraulicProfileSummary | null;
  pipeProfileLoading: boolean;
  pipeProfileError: string | null;
  onRetryPipeProfile: () => void;
  pipeFlowCurve: Array<{ x: number; y: number }>;
  pipeFlowCurveLoading: boolean;
  pipeFlowCurveError: string | null;
  onRetryPipeFlowCurve: () => void;
  // Bernoulli
  bernD1: number;
  bernD2: number;
  bernQ: number;
  bernP1: number;
  bernZ2: number;
  bernLoss: number;
  bernResult: EngineResult<CalculationOutput>;
  bernProfileSummary: HydraulicProfileSummary | null;
  bernProfileLoading: boolean;
  bernProfileError: string | null;
  onRetryBernProfile: () => void;
  // Venturi
  ventD1: number;
  ventD2: number;
  ventQ: number;
  ventCd: number;
  venturiComputed: {
    beta: number;
    v1: number;
    v2: number;
    dpKpa: number;
    dhWater: number;
  };
  ventProfileSummary: HydraulicProfileSummary | null;
  ventProfileLoading: boolean;
  ventProfileError: string | null;
  onRetryVentProfile: () => void;
  ventFlowCurve: Array<{ x: number; y: number }>;
  ventFlowCurveLoading: boolean;
  ventFlowCurveError: string | null;
  onRetryVentFlowCurve: () => void;
  // Hydrostatics
  hydroH: number;
  hydroP0: number;
  hydroResult: EngineResult<CalculationOutput>;
}

export function VirtualLabStage({
  activeExperiment,
  fluid,
  settings,
  fmt,
  flowGeometry,
  onChangeFlowGeometry,
  pipeD,
  pipeSecondaryD,
  pipeL,
  pipeQ,
  activeRoughnessMm,
  pipeResult,
  pipeProfileSummary,
  pipeProfileLoading,
  pipeProfileError,
  onRetryPipeProfile,
  pipeFlowCurve,
  pipeFlowCurveLoading,
  pipeFlowCurveError,
  onRetryPipeFlowCurve,
  bernD1,
  bernD2,
  bernQ,
  bernP1,
  bernZ2,
  bernLoss,
  bernResult,
  bernProfileSummary,
  bernProfileLoading,
  bernProfileError,
  onRetryBernProfile,
  ventD1,
  ventD2,
  ventQ,
  ventCd,
  venturiComputed,
  ventProfileSummary,
  ventProfileLoading,
  ventProfileError,
  onRetryVentProfile,
  ventFlowCurve,
  ventFlowCurveLoading,
  ventFlowCurveError,
  onRetryVentFlowCurve,
  hydroH,
  hydroP0,
  hydroResult,
}: VirtualLabStageProps) {
  return (
    <div className="lg:col-span-7 space-y-6">
      {activeExperiment === 'pipe_flow' && pipeResult.ok && (() => {
        const re = pipeResult.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
        const fVal = pipeResult.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
        const dpKpa = pipeResult.data.secondaryResults.find((s) => s.symbol === '\\Delta p')?.value ?? 0;
        const vSi = (pipeQ / 1000) / ((Math.PI * Math.pow(pipeD / 1000, 2)) / 4);
        const relRoughness = (activeRoughnessMm / 1000) / (pipeD / 1000);
        const secDiamMm =
          flowGeometry === 'sudden_expansion'
            ? Math.max(pipeD * 1.25, pipeSecondaryD)
            : Math.min(pipeD * 0.9, pipeSecondaryD);

        return (
          <>
            <LazyFluidFlow3DViewer
              geometry={flowGeometry}
              onChangeGeometry={onChangeFlowGeometry}
              diameterMm={pipeD}
              secondaryDiameterMm={secDiamMm}
              lengthM={pipeL}
              velocityMs={vSi}
              reynolds={re}
              headLossM={pipeProfileSummary?.totalHeadLossM ?? pipeResult.data.primaryResult.value}
              deltaPressureKpa={pipeProfileSummary?.deltaPressureKpa ?? dpKpa}
              piezometerHeadsM={pipeProfileSummary?.piezometerHeadsM}
              piezometerLabels={pipeProfileSummary?.piezometerLabels}
              fluidColorHex={fluid.colorHex}
              fluidOpacity={fluid.opacity}
              isGas={fluid.category === 'gaz'}
              useFrenchComma={settings.useFrenchComma}
            />

            <HydraulicProfileChart
              points={pipeProfileSummary?.points ?? []}
              useFrenchComma={settings.useFrenchComma}
              loading={pipeProfileLoading}
              error={pipeProfileError}
              onRetry={onRetryPipeProfile}
            />

            <MoodyDiagram
              currentReynolds={re}
              currentFrictionFactor={fVal}
              relativeRoughness={relRoughness}
              useFrenchComma={settings.useFrenchComma}
            />

            <ScientificChart
              title={`Courbe caractéristique résistante ΔH(Q) — D = ${pipeD} mm, L = ${pipeL} m`}
              subtitle="Calcul déterministe Darcy–Weisbach + Colebrook–White sur 20 débits"
              xLabel="Débit volumique Q (L/s)"
              yLabel="Perte de charge ΔH (m)"
              xUnit="L/s"
              yUnit="m"
              exportFilePrefix="courbe_pertes_charge_labo"
              loading={pipeFlowCurveLoading}
              error={pipeFlowCurveError}
              onRetry={onRetryPipeFlowCurve}
              series={[
                {
                  id: 'dh_pipe',
                  name: 'ΔH(Q) conduite',
                  color: '#0284c7',
                  mode: 'line',
                  points: pipeFlowCurve,
                },
                {
                  id: 'op_pipe',
                  name: 'Point courant',
                  color: '#dc2626',
                  mode: 'scatter',
                  points: [{ x: pipeQ, y: pipeResult.data.primaryResult.value }],
                },
              ]}
            />
          </>
        );
      })()}

      {activeExperiment === 'bernoulli' && bernResult.ok && (() => {
        const v1 = bernResult.data.secondaryResults.find((s) => s.symbol === 'v_1')?.value ?? 0;
        const v2 = bernResult.data.secondaryResults.find((s) => s.symbol === 'v_2')?.value ?? 0;
        const H1 = bernResult.data.secondaryResults.find((s) => s.symbol === 'H_1')?.value ?? 0;
        const H2 = bernResult.data.secondaryResults.find((s) => s.symbol === 'H_2')?.value ?? 0;
        const p2 = bernResult.data.primaryResult.value;

        const g = settings.gravity;
        const hp1 = (bernP1 * 1000) / (fluid.density * g);
        const hv1 = (v1 * v1) / (2 * g);
        const hp2 = (p2 * 1000) / (fluid.density * g);
        const hv2 = (v2 * v2) / (2 * g);
        const maxBar = Math.max(H1, H2, 5);

        return (
          <>
            <BernoulliSchematic
              d1Mm={bernD1}
              d2Mm={bernD2}
              z2M={bernZ2}
              v1Ms={v1}
              v2Ms={v2}
              p1Kpa={bernP1}
              p2Kpa={p2}
              headLossM={bernLoss}
              useFrenchComma={settings.useFrenchComma}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                <MathText text={"Répartition de la charge hydraulique totale $H$ (en mètres de fluide)"} />
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { title: 'Section 1 (Amont)', hp: Math.max(0, hp1), hv: hv1, z: 0, loss: 0, total: H1 },
                  { title: 'Section 2 (Aval)', hp: Math.max(0, hp2), hv: hv2, z: Math.max(0, bernZ2), loss: bernLoss, total: H2 },
                ].map((bar) => (
                  <div key={bar.title} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{bar.title}</span>
                      <span className="font-mono tabular-nums"><MathFormula latex="H" /> = {fmt(bar.total)} m</span>
                    </div>
                    <div className="h-6 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                      <div style={{ width: `${(bar.hp / maxBar) * 100}%` }} className="bg-[#0066CC]" title="Hauteur de pression" />
                      <div style={{ width: `${(bar.hv / maxBar) * 100}%` }} className="bg-emerald-600" title="Hauteur cinétique" />
                      <div style={{ width: `${(bar.z / maxBar) * 100}%` }} className="bg-amber-500" title="Cote z" />
                      {bar.loss > 0 && (
                        <div style={{ width: `${(bar.loss / maxBar) * 100}%` }} className="bg-rose-500/80" title="Perte de charge ΔH" />
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                        <MathText text={`Pression $p/(\\rho g)$ : ${fmt(bar.hp)} m`} />
                        <MathText text={`Cinétique $v^2/(2g)$ : ${fmt(bar.hv)} m`} />
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                        <MathText text={`Altitude $z$ : ${fmt(bar.z)} m`} />
                        {bar.loss > 0 && (
                          <MathText text={`Pertes $\\Delta H$ : ${fmt(bar.loss)} m`} />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <HydraulicProfileChart
              title="Profil axial Bernoulli — Ligne piézométrique (LP) & Ligne de charge totale (LCT)"
              points={bernProfileSummary?.points ?? []}
              useFrenchComma={settings.useFrenchComma}
              loading={bernProfileLoading}
              error={bernProfileError}
              onRetry={onRetryBernProfile}
            />
          </>
        );
      })()}

      {activeExperiment === 'venturi' && (
          <>
            <LazyFluidFlow3DViewer
              geometry="venturi"
              diameterMm={ventD1}
              secondaryDiameterMm={Math.min(ventD2, ventD1 - 5)}
              lengthM={2.5}
              velocityMs={venturiComputed.v1}
              reynolds={ventProfileSummary?.reynolds ?? 0}
              headLossM={venturiComputed.dhWater}
              deltaPressureKpa={venturiComputed.dpKpa}
              piezometerHeadsM={ventProfileSummary?.piezometerHeadsM}
              piezometerLabels={ventProfileSummary?.piezometerLabels}
              fluidColorHex={fluid.colorHex}
              fluidOpacity={fluid.opacity}
              isGas={fluid.category === 'gaz'}
              useFrenchComma={settings.useFrenchComma}
            />

            <HydraulicProfileChart
              title="Profil de dépression axiale — Tube de Venturi (LP & LCT)"
              points={ventProfileSummary?.points ?? []}
              useFrenchComma={settings.useFrenchComma}
              loading={ventProfileLoading}
              error={ventProfileError}
              onRetry={onRetryVentProfile}
            />

            <ScientificChart
              title="Courbe d’étalonnage Δp(Q) du Venturimètre"
              subtitle={`D₁ = ${ventD1} mm, D₂ = ${ventD2} mm, Cd = ${ventCd}`}
              xLabel="Débit Q (L/s)"
              yLabel="Dépression Δp (kPa)"
              xUnit="L/s"
              yUnit="kPa"
              exportFilePrefix="etalonnage_venturi"
              loading={ventFlowCurveLoading}
              error={ventFlowCurveError}
              onRetry={onRetryVentFlowCurve}
              series={[
                {
                  id: 'venturi_curve',
                  name: 'Modèle ISO 5167-4 Δp(Q)',
                  color: '#0284c7',
                  mode: 'line',
                  points: ventFlowCurve,
                },
                {
                  id: 'venturi_active',
                  name: 'Point actif',
                  color: '#dc2626',
                  mode: 'scatter',
                  points: [{ x: ventQ, y: venturiComputed.dpKpa }],
                },
              ]}
            />
          </>
      )}

      {activeExperiment === 'hydrostatics' && hydroResult.ok && (
        <HydrostaticsSchematic
          depthM={hydroH}
          p0Kpa={hydroP0}
          pBottomKpa={hydroResult.data.primaryResult.value}
          densityKgM3={fluid.density}
          useFrenchComma={settings.useFrenchComma}
        />
      )}
    </div>
  );
}
