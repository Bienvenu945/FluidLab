import { MutableRefObject } from 'react';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { TpPumpReportSnapshot } from '../../services/storage/localStore';

interface TpPumpReportSectionProps {
  snapshot: TpPumpReportSnapshot;
  pumpChartSeries: Array<{
    id: string;
    name: string;
    color: string;
    mode: 'line' | 'scatter' | 'line+markers';
    points: Array<{ x: number; y: number }>;
  }>;
  pumpChartCaptureRef: MutableRefObject<(() => string | null) | null>;
  fmt: (val: number) => string;
}

export function TpPumpReportSection({
  snapshot,
  pumpChartSeries,
  pumpChartCaptureRef,
  fmt,
}: TpPumpReportSectionProps) {
  return (
    <section className="space-y-6">
      <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/40 dark:bg-sky-950/20">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
          4. Synthèse de fonctionnement hydraulique — {snapshot.pumpName}
        </h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 mb-3">
          <span>Source : {snapshot.provenanceLabel}</span>
          <span>Constructeur : {snapshot.manufacturer} ({snapshot.modelRef})</span>
        </div>
        <div className="mb-3 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <MathFormula
            latex="H_{\text{pompe}}(Q) = H_{\text{réseau}}(Q), \qquad \mathrm{NPSH}_a \ge \mathrm{NPSH}_r + 0{,}5\text{ m}"
            block
            align="left"
          />
        </div>
        {snapshot.operatingPoint ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-slate-500">Débit fonctionnement</div>
              <div className="font-bold text-sky-700 dark:text-sky-400">
                {fmt(snapshot.operatingPoint.qDisplay)} {snapshot.qUnit}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-slate-500"><MathText text={"Hauteur $H_f$"} /></div>
              <div className="font-bold text-slate-900 dark:text-white">
                {fmt(snapshot.operatingPoint.hM)} m
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-slate-500">Rendement / Puissance</div>
              <div className="font-bold text-slate-900 dark:text-white">
                {snapshot.operatingPoint.etaPercent !== null
                  ? `${fmt(snapshot.operatingPoint.etaPercent)} %`
                  : 'N/C'}{' '}
                / {snapshot.operatingPoint.pAbsKw !== null ? `${fmt(snapshot.operatingPoint.pAbsKw)} kW` : 'N/C'}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-slate-500"><MathText text={"Marge $\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$"} /></div>
              <div className="font-bold text-slate-900 dark:text-white">
                {snapshot.operatingPoint.cavitationMarginM !== null
                  ? `${fmt(snapshot.operatingPoint.cavitationMarginM)} m`
                  : 'Non évaluée'}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-amber-700 dark:text-amber-300">
            Aucune intersection trouvée entre la courbe de pompe et la courbe du réseau.
          </div>
        )}
      </div>

      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="py-2 px-3"><MathText text={`$Q$ (${snapshot.qUnit})`} /></th>
              <th className="py-2 px-3"><MathText text={"$H_{\\text{pompe}}$ (m)"} /></th>
              <th className="py-2 px-3"><MathText text={"$H_{\\text{réseau}}$ (m)"} /></th>
              <th className="py-2 px-3"><MathText text={"$P_{\\text{abs}}$ (kW)"} /></th>
              <th className="py-2 px-3"><MathText text={"$\\eta$ (%)"} /></th>
              <th className="py-2 px-3"><MathText text={"$\\mathrm{NPSH}_r$ (m)"} /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
            {snapshot.curveRows.map((r, i) => (
              <tr key={i}>
                <td className="py-2 px-3">{fmt(r.q)}</td>
                <td className="py-2 px-3">{fmt(r.hM)}</td>
                <td className="py-2 px-3 text-amber-700 dark:text-amber-400">{fmt(r.hNetM)}</td>
                <td className="py-2 px-3">{r.pAbsKw !== null ? fmt(r.pAbsKw) : '—'}</td>
                <td className="py-2 px-3">{r.etaPercent !== null ? fmt(r.etaPercent) : '—'}</td>
                <td className="py-2 px-3">{r.npshrM !== null ? fmt(r.npshrM) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pumpChartSeries.length > 0 && (
        <ScientificChart
          title="Courbes Pompe H(Q) et Réseau H_res(Q)"
          xLabel={`Débit Q (${snapshot.qUnit})`}
          yLabel="Hauteur manométrique H (m)"
          xUnit={snapshot.qUnit}
          yUnit="m"
          exportFilePrefix="rapport_pompe_courbe"
          captureRef={pumpChartCaptureRef}
          series={pumpChartSeries}
        />
      )}
    </section>
  );
}
