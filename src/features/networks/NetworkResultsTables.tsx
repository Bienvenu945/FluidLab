import { MathText } from '../../components/scientific/MathFormula';
import { solveHardyCrossNetwork } from '../../physics/calculations/hardyCross';

interface NetworkResultsTablesProps {
  resultTab: 'pipes' | 'nodes' | 'iterations';
  onChangeResultTab: (tab: 'pipes' | 'nodes' | 'iterations') => void;
  solved: ReturnType<typeof solveHardyCrossNetwork>;
  fmt: (val: number, d?: number) => string;
}

export function NetworkResultsTables({
  resultTab,
  onChangeResultTab,
  solved,
  fmt,
}: NetworkResultsTablesProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
          {[
            { id: 'pipes' as const, label: 'Équilibrage conduites' },
            { id: 'nodes' as const, label: 'Charges & Pressions nodales' },
            { id: 'iterations' as const, label: 'Journal de convergence' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeResultTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                resultTab === t.id
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          <MathText text={"Darcy–Weisbach + Colebrook–White | Tolérance $10^{-4}$ L/s"} />
        </span>
      </div>

      {resultTab === 'pipes' && (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-2 px-3">Conduite</th>
                <th className="py-2 px-3">Sens orienté</th>
                <th className="py-2 px-3"><MathText text={"Débit $Q$ (L/s)"} /></th>
                <th className="py-2 px-3"><MathText text={"Vitesse $v$ (m/s)"} /></th>
                <th className="py-2 px-3"><MathText text={"Reynolds $Re$"} /></th>
                <th className="py-2 px-3"><MathText text={"Facteur $f$"} /></th>
                <th className="py-2 px-3"><MathText text={"Perte $\\Delta H$ (m)"} /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {solved.pipes.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{p.id}</td>
                  <td className="py-2 px-3 text-slate-500">
                    {p.flowLs >= 0 ? `${p.fromNodeId} → ${p.toNodeId}` : `${p.toNodeId} → ${p.fromNodeId} (inversé)`}
                  </td>
                  <td className="py-2 px-3 text-sky-700 dark:text-sky-400 font-semibold">
                    {fmt(p.flowLs, 2)}
                  </td>
                  <td className="py-2 px-3">{fmt(p.velocityMs, 2)}</td>
                  <td className="py-2 px-3">{fmt(p.reynolds, 0)}</td>
                  <td className="py-2 px-3">{fmt(p.frictionFactor, 4)}</td>
                  <td className="py-2 px-3">{fmt(p.headLossM, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {resultTab === 'nodes' && (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-2 px-3">Nœud</th>
                <th className="py-2 px-3"><MathText text={"Cote $z$ (m)"} /></th>
                <th className="py-2 px-3"><MathText text={"Demande $q$ (L/s)"} /></th>
                <th className="py-2 px-3"><MathText text={"Charge $H$ (m)"} /></th>
                <th className="py-2 px-3">Pression (mCE)</th>
                <th className="py-2 px-3">Pression (kPa)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {solved.nodes.map((n) => (
                <tr key={n.id}>
                  <td className="py-2 px-3 font-sans font-medium text-slate-900 dark:text-white">
                    {n.id} — {n.label}
                  </td>
                  <td className="py-2 px-3">{fmt(n.elevationM, 2)}</td>
                  <td className="py-2 px-3">{fmt(n.demandLs, 2)}</td>
                  <td className="py-2 px-3 font-semibold text-sky-700 dark:text-sky-400">
                    {fmt(n.headM, 2)}
                  </td>
                  <td className={`py-2 px-3 font-semibold ${n.pressureHeadM < 0 ? 'text-rose-600' : ''}`}>
                    {fmt(n.pressureHeadM, 2)}
                  </td>
                  <td className="py-2 px-3">{fmt(n.pressureKpa, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {resultTab === 'iterations' && (
        <div className="overflow-x-auto max-h-64 border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 sticky top-0">
              <tr>
                <th className="py-2 px-3">Itération</th>
                <th className="py-2 px-3"><MathText text={"Correction max $|\\Delta Q|$ (L/s)"} /></th>
                <th className="py-2 px-3">Résidu fermeture maille max (m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {solved.history.map((row) => (
                <tr key={row.iteration}>
                  <td className="py-1.5 px-3">{row.iteration}</td>
                  <td className="py-1.5 px-3">{fmt(row.maxDeltaQLs, 5)}</td>
                  <td className="py-1.5 px-3">{fmt(row.maxLoopClosureM, 5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
