import { AlertTriangle, BookmarkCheck, Check, Copy, HelpCircle } from 'lucide-react';
import { solveFrictionFactor } from '../../physics/calculations/engine';
import { CalculationOutput } from '../../physics/types';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings } from '../../services/storage/localStore';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import {
  HydrostaticsSchematic,
  PipeFlowSchematic,
  VenturiSchematic,
} from '../../components/scientific/HydraulicSchematics';
import { MoodyDiagram } from '../../components/scientific/MoodyDiagram';

interface CalculatorResultPanelProps {
  result: CalculationOutput | null;
  settings: FluidLabSettings;
  copied: boolean;
  onCopySummary: () => void;
  onSaveCalculation: (calc: CalculationOutput) => void;
  onOpenHelp: () => void;
}

export function CalculatorResultPanel({
  result,
  settings,
  copied,
  onCopySummary,
  onSaveCalculation,
  onOpenHelp,
}: CalculatorResultPanelProps) {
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
            Renseignez les grandeurs physiques puis lancez le calcul pour afficher les conversions normalisées, les étapes littérales et l’interprétation physique.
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
              {result.model.name} · v{result.model.version}
            </div>
            <h3 className="text-[19px] font-semibold text-[var(--label)] mt-1">
              <MathText text={result.primaryResult.label} />
            </h3>
            <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-[var(--water)]">
                {fmt(result.primaryResult.value)}
              </span>
              <span className="text-lg font-mono text-[var(--label-2)]">
                {result.primaryResult.unit}
              </span>
            </div>
            {result.primaryResult.categoryLabel && (
              <div className="mt-2 inline-flex items-center gap-2 text-[14px] font-medium text-[var(--label)]">
                <span className="w-2 h-2 rounded-full bg-[var(--water)]" aria-hidden="true" />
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
            <ul className="list-disc pl-5 space-y-0.5">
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
              Hypothèses & domaine de validité
            </h4>
            <ul className="text-[14px] text-[var(--label-2)] space-y-1.5 list-disc pl-5">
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
            Références : {result.model.references.join(' · ')}
          </p>
        </div>
      </section>

      {/* Contextual Schematics & Moody Diagram */}
      {result.toolId === 'head_loss' && (() => {
        const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
        const dM = getIn('diameter');
        const lM = getIn('length');
        const epsM = getIn('roughness');
        const qM3S = getIn('flowRate');
        const vMs = dM > 0 ? qM3S / ((Math.PI * dM * dM) / 4) : 0;
        const reVal = result.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
        const fVal = result.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
        const relRough = dM > 0 ? epsM / dM : 0.0005;
        return (
          <>
            <PipeFlowSchematic
              diameterMm={dM * 1000}
              lengthM={lM}
              velocityMs={vMs}
              reynolds={reVal}
              headLossM={result.primaryResult.value}
              useFrenchComma={settings.useFrenchComma}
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
        const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
        const d1Mm = getIn('d1') * 1000;
        const d2Mm = getIn('d2') * 1000;
        const dpKpa = getIn('deltaP') / 1000;
        const rho = getIn('density') || 998.2;
        const qM3S = result.secondaryResults.find((s) => s.symbol === 'Q_{SI}')?.value ?? 0;
        const v1 = d1Mm > 0 ? qM3S / ((Math.PI * Math.pow(d1Mm / 1000, 2)) / 4) : 0;
        const v2 = d2Mm > 0 ? qM3S / ((Math.PI * Math.pow(d2Mm / 1000, 2)) / 4) : 0;
        return (
          <VenturiSchematic
            d1Mm={d1Mm}
            d2Mm={d2Mm}
            v1Ms={v1}
            v2Ms={v2}
            dpKpa={dpKpa}
            dhWaterM={(dpKpa * 1000) / (rho * settings.gravity)}
            useFrenchComma={settings.useFrenchComma}
          />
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
