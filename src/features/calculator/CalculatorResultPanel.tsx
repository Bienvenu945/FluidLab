import { useState } from 'react';
import { AlertTriangle, BookmarkCheck, Check, Copy, HelpCircle } from 'lucide-react';
import { useCurveRequest } from '../../hooks/useCurveApi';
import { fetchHydraulicProfile } from '../../services/curveApi';
import { solveFrictionFactor } from '../../physics/calculations/engine';
import { FlowGeometryType } from '../../physics/fluids/customFluid';
import { CalculationOutput } from '../../physics/types';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings } from '../../services/storage/localStore';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { HydrostaticsSchematic } from '../../components/scientific/HydraulicSchematics';
import { HydraulicProfileChart } from '../../components/scientific/HydraulicProfileChart';
import { MoodyDiagram } from '../../components/scientific/MoodyDiagram';
import { LazyFluidFlow3DViewer } from '../../components/scientific/three/LazyThreeViewers';

interface CalculatorResultPanelProps {
  result: CalculationOutput | null;
  settings: FluidLabSettings;
  copied: boolean;
  fluidColorHex?: string;
  pInletKpa?: number;
  onCopySummary: () => void;
  onSaveCalculation: (calc: CalculationOutput) => void;
  onOpenHelp: () => void;
}

export function CalculatorResultPanel({
  result,
  settings,
  copied,
  fluidColorHex = '#0ea5e9',
  pInletKpa = 200,
  onCopySummary,
  onSaveCalculation,
  onOpenHelp,
}: CalculatorResultPanelProps) {
  const [flowGeom, setFlowGeom] = useState<FlowGeometryType>('straight');

  const getIn = (id: string) => result?.inputs.find((i) => i.id === id)?.siValue ?? 0;
  const isHeadLoss = result?.toolId === 'head_loss';
  const isVenturi = result?.toolId === 'venturi';

  const dM = getIn('diameter') || 0.1;
  const lM = getIn('length') || 20;
  const epsM = getIn('roughness');
  const qM3S = getIn('flowRate');
  const rhoSi = getIn('density') || 998.2;
  const muSi = getIn('viscosity') || 1.002e-3;
  const kVal = getIn('kSingular');

  const ventD1M = getIn('d1') || 0.12;
  const ventD2M = getIn('d2') || 0.06;
  const ventRho = getIn('density') || 998.2;
  const ventQM3S = result?.secondaryResults.find((s) => s.symbol === 'Q_{SI}')?.value ?? 0;

  const profileReq = useCurveRequest(
    (signal) => {
      if (isHeadLoss) {
        return fetchHydraulicProfile(
          {
            geometry: flowGeom,
            density_kg_m3: rhoSi,
            viscosity_pa_s: muSi,
            diameter_m: dM,
            length_m: lM,
            roughness_m: epsM,
            flow_rate_m3_s: qM3S,
            p_inlet_kpa: pInletKpa,
            k_singular: kVal,
            gravity: settings.gravity,
          },
          signal
        );
      }
      return fetchHydraulicProfile(
        {
          geometry: 'venturi',
          density_kg_m3: ventRho,
          viscosity_pa_s: 1.002e-3,
          diameter_m: ventD1M,
          secondary_diameter_m: ventD2M,
          length_m: Math.max(2, ventD1M * 18),
          roughness_m: 0.000045,
          flow_rate_m3_s: ventQM3S,
          p_inlet_kpa: pInletKpa,
          gravity: settings.gravity,
        },
        signal
      );
    },
    [
      result?.toolId,
      flowGeom,
      rhoSi,
      muSi,
      dM,
      lM,
      epsM,
      qM3S,
      kVal,
      ventRho,
      ventD1M,
      ventD2M,
      ventQM3S,
      pInletKpa,
      settings.gravity,
    ],
    { enabled: isHeadLoss || isVenturi, debounceMs: 160 }
  );

  const fmt = (val: number) =>
    formatScientific(val, settings.decimals, settings.useFrenchComma);

  if (!result) {
    return (
      <div className="lg:col-span-7">
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-8 text-center">
          <p className="text-[17px] font-medium text-[var(--label)]">
            Prêt pour la résolution SI
          </p>
          <p className="mt-2 text-[15px] text-[var(--label-2)] max-w-md mx-auto">
            Renseignez les grandeurs physiques (mode Catalogue, $f(T)$ ou Personnalisé) pour observer en direct les résultats SI, la scène 3D WebGL et les courbes ECharts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="lg:col-span-7 space-y-6">
      {/* Primary Engineering Instrument Readout */}
      <section className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[var(--separator)]">
          <div className="min-w-0">
            <div className="text-[13px] text-[var(--label-2)]">
              {result.model.name} (v{result.model.version})
            </div>
            <h3 className="text-[19px] font-semibold text-[var(--label)] mt-1">
              <MathText text={result.primaryResult.label} />
            </h3>
            <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-[var(--water)]">
                {fmt(result.primaryResult.value)}
              </span>
              <span className="text-lg font-mono text-[var(--label-2)]">
                {result.primaryResult.unit === 'm' && result.toolId === 'head_loss'
                  ? 'mCE'
                  : result.primaryResult.unit}
              </span>
            </div>
            {result.primaryResult.categoryLabel && (
              <div className="mt-2 inline-flex items-center gap-2 text-[14px] font-medium text-[var(--water)]">
                <span><MathText text={result.primaryResult.categoryLabel} /></span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onCopySummary}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[var(--water)]" />
              ) : (
                <Copy className="w-4 h-4 text-[var(--label-2)]" />
              )}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSaveCalculation(result)}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] whitespace-nowrap cursor-pointer"
            >
              <BookmarkCheck className="w-4 h-4 text-[var(--water)]" />
              <span>Enregistrer</span>
            </button>
            <button
              type="button"
              onClick={onOpenHelp}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Aide méthode</span>
            </button>
          </div>
        </div>

        {result.warnings.length > 0 && (
          <div className="p-4 rounded-xl border border-[var(--warn)]/40 bg-[var(--warn)]/8 text-[14px] text-[var(--warn)] space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Limites et avertissements</span>
            </div>
            <ul className="list-none pl-0 space-y-1">
              {result.warnings.map((w, idx) => (
                <li key={idx}><MathText text={w} /></li>
              ))}
            </ul>
          </div>
        )}

        {/* Secondary Derived Quantities in Grouped List */}
        {result.secondaryResults.length > 0 && (
          <div className="space-y-1.5">
            <h4 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Grandeurs dérivées
            </h4>
            <div className="group-list">
              {result.secondaryResults.map((sec, idx) => (
                <div key={idx} className="group-row items-baseline">
                  <div className="min-w-0 pr-3">
                    <div className="text-[15px] font-medium text-[var(--label)] flex items-center gap-1.5 flex-wrap">
                      <MathText text={sec.label} />
                      <span className="text-[13px] text-[var(--label-2)]">
                        (<MathFormula latex={sec.symbol} />)
                      </span>
                    </div>
                    {sec.note && (
                      <div className="text-[13px] text-[var(--label-2)]">
                        <MathText text={sec.note} />
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums text-[17px] font-semibold text-[var(--label)]">
                    {fmt(sec.value)}{' '}
                    <span className="text-[14px] font-normal text-[var(--label-2)]">
                      {sec.unit}
                    </span>
                    {sec.siUnit === 'Pa' && (
                      <div className="text-[12px] font-normal text-[var(--label-2)]">
                        ({fmt(sec.siValue / 1e5)} bar)
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Model Formula & Validity Domain */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <h4 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Formule du modèle
            </h4>
            <div className="p-4 rounded-[14px] bg-[var(--surface-2)] border border-[var(--separator)]">
              <MathFormula
                latex={result.model.formulaLatex}
                block
                caption="Relation théorique de référence"
                copyable
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <h4 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Hypothèses &amp; domaine de validité
            </h4>
            <ul className="text-[14px] text-[var(--label-2)] space-y-1.5 list-none pl-0">
              {result.model.assumptions.map((a, idx) => (
                <li key={idx}><MathText text={a} /></li>
              ))}
              <li>Validité : <MathText text={result.model.validityDomain} /></li>
            </ul>
          </div>
        </div>

        {/* Normalized SI Inputs Grouped List */}
        <div className="space-y-1.5">
          <h4 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
            Données d’entrée et normalisation SI
          </h4>
          <div className="group-list">
            {result.inputs.map((inp) => (
              <div key={inp.id} className="group-row flex-wrap sm:flex-nowrap">
                <span className="text-[15px] text-[var(--label)] min-w-0 flex-1 pr-2">
                  <MathText text={inp.label} />{' '}
                  <span className="text-[13px] text-[var(--label-2)]">
                    (<MathFormula latex={inp.symbol} />)
                  </span>
                </span>
                <div className="flex items-baseline gap-3 shrink-0 font-mono tabular-nums text-right ml-auto">
                  <span className="text-[15px] font-semibold text-[var(--label)]">
                    {fmt(inp.value)} {inp.unit}
                  </span>
                  <span className="text-[13px] text-[var(--label-2)]">
                    ({fmt(inp.siValue)} {inp.siUnit})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Resolution Steps */}
        <div className="space-y-1.5">
          <h4 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
            Étapes de résolution
          </h4>
          <ol className="group-list">
            {result.steps.map((step, i) => (
              <li key={i} className="p-4 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--tint)] font-mono text-[13px] font-bold shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-[15px] font-semibold text-[var(--label)]">
                    <MathText text={step.title} />
                  </span>
                </div>
                {step.formulaLatex && (
                  <div className="px-3 py-2 rounded-lg bg-[var(--surface-2)] border border-[var(--separator)] overflow-x-auto text-[14px]">
                    <MathFormula latex={step.formulaLatex} />
                  </div>
                )}
                {step.substitution && (
                  <div className="px-3 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--separator)] overflow-x-auto text-[14px] text-[var(--label-2)]">
                    <MathFormula latex={step.substitution} />
                  </div>
                )}
                <div className="text-[15px] font-mono tabular-nums font-medium text-[var(--tint)]">
                  <MathText text={step.resultText} />
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Physical Interpretation */}
        <div className="pt-4 border-t border-[var(--separator)] space-y-1.5">
          <h4 className="text-[13px] font-medium text-[var(--label-2)]">
            Interprétation physique
          </h4>
          <p className="text-[15px] text-[var(--label)] leading-relaxed">
            <MathText text={result.interpretation} />
          </p>
          <p className="text-[13px] text-[var(--label-2)]">
            Références : {result.model.references.join(' | ')}
          </p>
        </div>
      </section>

      {/* Contextual 3D CFD Flow, Hydraulic Profile & Moody Diagram */}
      {result.toolId === 'head_loss' && (() => {
        const hlDiameterM = getIn('diameter');
        const hlLengthM = getIn('length');
        const hlEpsM = getIn('roughness');
        const hlQM3S = getIn('flowRate');
        const hlRhoSi = getIn('density') || 998.2;
        const vMs = hlDiameterM > 0 ? hlQM3S / ((Math.PI * hlDiameterM * hlDiameterM) / 4) : 0;
        const reVal = result.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
        const fVal = result.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
        const dpKpa = result.secondaryResults.find((s) => s.symbol === '\\Delta p')?.value ?? 0;
        const relRough = hlDiameterM > 0 ? hlEpsM / hlDiameterM : 0.0005;
        const profile = profileReq.data;

        return (
          <>
            <LazyFluidFlow3DViewer
              geometry={flowGeom}
              onChangeGeometry={setFlowGeom}
              diameterMm={hlDiameterM * 1000}
              lengthM={hlLengthM}
              velocityMs={vMs}
              reynolds={reVal}
              headLossM={result.primaryResult.value}
              deltaPressureKpa={dpKpa}
              piezometerHeadsM={profile?.piezometerHeadsM}
              piezometerLabels={profile?.piezometerLabels}
              fluidColorHex={fluidColorHex}
              isGas={hlRhoSi < 20}
              useFrenchComma={settings.useFrenchComma}
              height={360}
            />
            <HydraulicProfileChart
              points={profile?.points ?? []}
              useFrenchComma={settings.useFrenchComma}
              height={290}
              loading={profileReq.loading}
              error={profileReq.error}
              onRetry={profileReq.retry}
            />
            <MoodyDiagram
              currentReynolds={reVal}
              currentFrictionFactor={fVal}
              relativeRoughness={relRough}
              useFrenchComma={settings.useFrenchComma}
            />
          </>
        );
      })()}

      {result.toolId === 'reynolds' && (() => {
        const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
        const dM = getIn('diameter');
        const reVal = result.primaryResult.value;
        const relRough = dM > 0 ? 0.000045 / dM : 0.0005;
        const fApprox = solveFrictionFactor(Math.max(100, reVal), relRough).f;
        return (
          <MoodyDiagram
            currentReynolds={reVal}
            currentFrictionFactor={fApprox}
            relativeRoughness={relRough}
            useFrenchComma={settings.useFrenchComma}
          />
        );
      })()}

      {result.toolId === 'venturi' && (() => {
        const dpKpa = getIn('deltaP') / 1000;
        const v1 = ventD1M > 0 ? ventQM3S / ((Math.PI * ventD1M * ventD1M) / 4) : 0;
        const reApprox = (ventRho * v1 * ventD1M) / 1.002e-3;
        const profile = profileReq.data;
        return (
          <>
            <LazyFluidFlow3DViewer
              geometry="venturi"
              diameterMm={ventD1M * 1000}
              secondaryDiameterMm={ventD2M * 1000}
              lengthM={Math.max(2, ventD1M * 18)}
              velocityMs={v1}
              reynolds={reApprox}
              headLossM={profile?.totalHeadLossM ?? 0}
              deltaPressureKpa={dpKpa}
              piezometerHeadsM={profile?.piezometerHeadsM}
              piezometerLabels={profile?.piezometerLabels}
              fluidColorHex={fluidColorHex}
              useFrenchComma={settings.useFrenchComma}
              height={340}
            />
            <HydraulicProfileChart
              points={profile?.points ?? []}
              useFrenchComma={settings.useFrenchComma}
              height={280}
              loading={profileReq.loading}
              error={profileReq.error}
              onRetry={profileReq.retry}
            />
          </>
        );
      })()}

      {result.toolId === 'hydrostatics' && (() => {
        const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
        const hM = getIn('depth');
        const p0Kpa = getIn('p0') / 1000;
        const rho = getIn('density') || 998.2;
        const pBottomKpa = p0Kpa + (rho * settings.gravity * hM) / 1000;
        return (
          <HydrostaticsSchematic
            depthM={hM}
            p0Kpa={p0Kpa}
            pBottomKpa={pBottomKpa}
            densityKgM3={rho}
            useFrenchComma={settings.useFrenchComma}
          />
        );
      })()}
    </div>
  );
}
