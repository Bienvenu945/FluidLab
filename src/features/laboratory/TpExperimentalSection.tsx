import React, { MutableRefObject } from 'react';
import { Trash2 } from 'lucide-react';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { TpReportRecord } from '../../services/storage/localStore';

interface TpExperimentalSectionProps {
  draft: TpReportRecord;
  paramInput: string;
  measuredInput: string;
  uncertaintyInput: string;
  trialError: string | null;
  tpChartSeries: Array<{
    id: string;
    name: string;
    color: string;
    mode: 'line' | 'scatter' | 'line+markers';
    points: Array<{ x: number; y: number }>;
  }>;
  tpChartCaptureRef: MutableRefObject<(() => string | null) | null>;
  fmt: (val: number) => string;
  onParamInputChange: (val: string) => void;
  onMeasuredInputChange: (val: string) => void;
  onUncertaintyInputChange: (val: string) => void;
  onExperimentTypeChange: (type: TpReportRecord['experimentType']) => void;
  onUpdateDraft: (updater: (prev: TpReportRecord) => TpReportRecord) => void;
  onAddTrial: (e: React.FormEvent) => void;
}

export function TpExperimentalSection({
  draft,
  paramInput,
  measuredInput,
  uncertaintyInput,
  trialError,
  tpChartSeries,
  tpChartCaptureRef,
  fmt,
  onParamInputChange,
  onMeasuredInputChange,
  onUncertaintyInputChange,
  onExperimentTypeChange,
  onUpdateDraft,
  onAddTrial,
}: TpExperimentalSectionProps) {
  return (
    <>
      <section className="no-print space-y-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <MathFormula
            latex={
              draft.experimentType === 'pipe_flow'
                ? '\\Delta H = f\\,\\frac{L}{D}\\,\\frac{v^2}{2g}'
                : draft.experimentType === 'hydrostatics'
                  ? 'p(h) = p_0 + \\rho\\,g\\,h'
                  : 'Q = C_d\\,A_2\\sqrt{\\frac{2\\,\\Delta p}{\\rho\\,(1 - \\beta^4)}}'
            }
            block
            align="left"
            caption="Relation analytique SI de référence"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Modèle théorique de référence
            </label>
            <select
              value={draft.experimentType}
              onChange={(e) => onExperimentTypeChange(e.target.value as TpReportRecord['experimentType'])}
              className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="pipe_flow">Darcy-Weisbach (ΔH en fonction de Q)</option>
              <option value="hydrostatics">Hydrostatique (p en fonction de h)</option>
              <option value="venturi">Venturimètre (Q en fonction de Δp)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              <MathText text={"Masse volumique $\\rho$ (kg/m³)"} />
            </label>
            <input
              type="number"
              step="0.1"
              value={draft.fixedParams.density}
              onChange={(e) =>
                onUpdateDraft((d) => ({
                  ...d,
                  fixedParams: { ...d.fixedParams, density: Number(e.target.value) || 998.2 },
                }))
              }
              className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          {draft.experimentType !== 'hydrostatics' && (
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                <MathText text={"Diamètre $D_1$ (mm)"} />
              </label>
              <input
                type="number"
                value={draft.fixedParams.diameterMm}
                onChange={(e) =>
                  onUpdateDraft((d) => ({
                    ...d,
                    fixedParams: { ...d.fixedParams, diameterMm: Number(e.target.value) || 25 },
                  }))
                }
                className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          )}
          {draft.experimentType === 'pipe_flow' && (
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                <MathText text={"Longueur $L$ (m)"} />
              </label>
              <input
                type="number"
                step="0.1"
                value={draft.fixedParams.lengthM}
                onChange={(e) =>
                  onUpdateDraft((d) => ({
                    ...d,
                    fixedParams: { ...d.fixedParams, lengthM: Number(e.target.value) || 2 },
                  }))
                }
                className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          )}
        </div>
      </section>

      <section className="no-print p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
        <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Ajouter une mesure expérimentale
        </h2>
        <form onSubmit={onAddTrial} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">
              Paramètre ({draft.parameterUnit})
            </label>
            <input
              type="text"
              value={paramInput}
              onChange={(e) => onParamInputChange(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">
              {draft.measuredLabel} mesurée ({draft.measuredUnit})
            </label>
            <input
              type="text"
              value={measuredInput}
              onChange={(e) => onMeasuredInputChange(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">
              Incertitude (± {draft.measuredUnit})
            </label>
            <input
              type="text"
              value={uncertaintyInput}
              onChange={(e) => onUncertaintyInputChange(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          >
            Ajouter la ligne
          </button>
        </form>
        {trialError && <p className="text-xs text-rose-600">{trialError}</p>}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          4. Tableau comparatif : Mesures expérimentales vs Modèle théorique SI
        </h2>

        {draft.trials.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-500">
            Aucune mesure saisie pour ce rapport. Ajoutez des points ci-dessus ou chargez l’exemple TP.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Paramètre ({draft.parameterUnit})</th>
                    <th className="py-2 px-3">Mesure ({draft.measuredUnit})</th>
                    <th className="py-2 px-3">Théorie ({draft.measuredUnit})</th>
                    <th className="py-2 px-3">Écart (%)</th>
                    <th className="no-print py-2 px-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                  {draft.trials.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 px-3">{fmt(row.parameterValue)}</td>
                      <td className="py-2 px-3">
                        {fmt(row.measuredValue)} ± {fmt(row.uncertaintyValue)}
                      </td>
                      <td className="py-2 px-3 text-sky-700 dark:text-sky-400">
                        {fmt(row.theoreticalValue)}
                      </td>
                      <td className="py-2 px-3">
                        {row.relativeErrorPercent >= 0 ? '+' : ''}
                        {fmt(row.relativeErrorPercent)} %
                      </td>
                      <td className="no-print py-2 px-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraft((d) => ({
                              ...d,
                              trials: d.trials.filter((t) => t.id !== row.id),
                            }))
                          }
                          aria-label="Supprimer cette mesure"
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {tpChartSeries.length > 0 && (
              <ScientificChart
                title="Comparaison Théorie vs Mesures expérimentales"
                xLabel={`Paramètre (${draft.parameterUnit})`}
                yLabel={`${draft.measuredLabel} (${draft.measuredUnit})`}
                xUnit={draft.parameterUnit}
                yUnit={draft.measuredUnit}
                exportFilePrefix="courbe_comparative_tp"
                captureRef={tpChartCaptureRef}
                series={tpChartSeries}
              />
            )}
          </div>
        )}
      </section>
    </>
  );
}
