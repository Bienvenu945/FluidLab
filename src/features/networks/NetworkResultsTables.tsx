import type { ReactNode } from 'react';
import { MathText } from '../../components/scientific/MathFormula';
import { solveHardyCrossNetwork } from '../../physics/calculations/hardyCross';

interface NetworkResultsTablesProps {
  resultTab: 'pipes' | 'nodes' | 'iterations';
  onChangeResultTab: (tab: 'pipes' | 'nodes' | 'iterations') => void;
  solved: ReturnType<typeof solveHardyCrossNetwork>;
  fmt: (val: number, d?: number) => string;
}

const tableClass =
  'w-full min-w-[760px] border-separate border-spacing-0 text-left text-xs';

const headCellClass =
  'sticky top-0 z-10 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400';

const bodyCellClass =
  'whitespace-nowrap border-b border-slate-100 px-3 py-3 text-right font-mono tabular-nums text-slate-700 transition-colors dark:border-slate-800/80 dark:text-slate-300';

function TableFrame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950/40">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/70 sm:px-4">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
          Défilement horizontal disponible
        </span>
      </div>
      <div className="max-w-full overflow-x-auto overscroll-x-contain">
        {children}
      </div>
    </div>
  );
}

export function NetworkResultsTables({
  resultTab,
  onChangeResultTab,
  solved,
  fmt,
}: NetworkResultsTablesProps) {
  const tabs = [
    { id: 'pipes' as const, label: 'Conduites', detail: solved.pipes.length },
    { id: 'nodes' as const, label: 'Nœuds', detail: solved.nodes.length },
    { id: 'iterations' as const, label: 'Convergence', detail: solved.history.length },
  ];

  return (
    <section
      aria-label="Résultats du calcul du réseau hydraulique"
      className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              Résultats hydrauliques
            </h2>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-sky-700 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-300">
              Hardy–Cross
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Bilan des conduites, états nodaux et historique de convergence.
          </p>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Modèle :
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Darcy–Weisbach · Colebrook–White
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Tolérance 10⁻⁴ L/s
          </span>
        </div>
      </div>

      <div
        className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-950"
        role="group"
        aria-label="Choisir le tableau de résultats"
      >
        {tabs.map((tab) => {
          const active = resultTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeResultTab(tab.id)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                active
                  ? 'bg-white text-sky-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                  active
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                    : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {tab.detail}
              </span>
            </button>
          );
        })}
      </div>

      {resultTab === 'pipes' && (
        <TableFrame label={`${solved.pipes.length} conduites analysées`}>
          <table className={tableClass}>
            <caption className="sr-only">Débits, vitesses, nombres de Reynolds, facteurs de frottement et pertes de charge par conduite.</caption>
            <thead>
              <tr>
                <th scope="col" className={`${headCellClass} text-left`}>Conduite</th>
                <th scope="col" className={`${headCellClass} text-left`}>Sens orienté</th>
                <th scope="col" className={headCellClass}><MathText text={\"Débit $Q$ (L/s)\"} /></th>
                <th scope="col" className={headCellClass}><MathText text={\"Vitesse $v$ (m/s)\"} /></th>
                <th scope="col" className={headCellClass}><MathText text={\"Reynolds $Re$\"} /></th>
                <th scope="col" className={headCellClass}><MathText text={\"Facteur $f$\"} /></th>
                <th scope="col" className={headCellClass}><MathText text={\"Perte $\\Delta H$ (m)\"} /></th>
              </tr>
            </thead>
            <tbody>
              {solved.pipes.map((p, index) => (
                <tr key={p.id} className={index % 2 === 0 ? 'bg-white dark:bg-slate-900/30' : 'bg-slate-50/70 dark:bg-slate-900/70'}>
                  <th scope="row" className="whitespace-nowrap border-b border-slate-100 px-3 py-3 text-left font-semibold text-slate-900 dark:border-slate-800 dark:text-white">{p.id}</th>
                  <td className="whitespace-nowrap border-b border-slate-100 px-3 py-3 text-left text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {p.flowLs >= 0 ? `${p.fromNodeId} → ${p.toNodeId}` : `${p.toNodeId} → ${p.fromNodeId} (inversé)`}
                  </td>
                  <td className={`${bodyCellClass} font-semibold text-sky-700 dark:text-sky-400`}>{fmt(p.flowLs, 2)}</td>
                  <td className={bodyCellClass}>{fmt(p.velocityMs, 2)}</td>
                  <td className={bodyCellClass}>{fmt(p.reynolds, 0)}</td>
                  <td className={bodyCellClass}>{fmt(p.frictionFactor, 4)}</td>
                  <td className={bodyCellClass}>{fmt(p.headLossM, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      )}

      {resultTab === 'nodes' && (
        <TableFrame label={`${solved.nodes.length} nœuds calculés`}>
          <table className={tableClass}>
            <caption className="sr-only">Cotes, demandes, charges et pressions calculées pour chaque nœud.</caption>
            <thead>
              <tr>
                <th scope="col" className={`${headCellClass} text-left`}>Nœud</th>
                <th scope="col" className={headCellClass}><MathText text={\"Cote $z$ (m)\"} /></th>
                <th scope="col" className={headCellClass}><MathText text={\"Demande $q$ (L/s)\"} /></th>
                <th scope="col" className={headCellClass}><MathText text={\"Charge $H$ (m)\"} /></th>
                <th scope="col" className={headCellClass}>Pression (mCE)</th>
                <th scope="col" className={headCellClass}>Pression (kPa)</th>
              </tr>
            </thead>
            <tbody>
              {solved.nodes.map((n, index) => (
                <tr key={n.id} className={index % 2 === 0 ? 'bg-white dark:bg-slate-900/30' : 'bg-slate-50/70 dark:bg-slate-900/70'}>
                  <th scope="row" className="whitespace-nowrap border-b border-slate-100 px-3 py-3 text-left font-sans font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
                    {n.id} <span className="font-normal text-slate-500 dark:text-slate-400">— {n.label}</span>
                  </th>
                  <td className={bodyCellClass}>{fmt(n.elevationM, 2)}</td>
                  <td className={bodyCellClass}>{fmt(n.demandLs, 2)}</td>
                  <td className={`${bodyCellClass} font-semibold text-sky-700 dark:text-sky-400`}>{fmt(n.headM, 2)}</td>
                  <td className={`${bodyCellClass} font-semibold ${n.pressureHeadM < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{fmt(n.pressureHeadM, 2)}</td>
                  <td className={bodyCellClass}>{fmt(n.pressureKpa, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      )}

      {resultTab === 'iterations' && (
        <TableFrame label={`${solved.history.length} itérations enregistrées`}>
          <table className={tableClass}>
            <caption className="sr-only">Historique des corrections de débit et des résidus de fermeture des mailles.</caption>
            <thead>
              <tr>
                <th scope="col" className={`${headCellClass} text-left`}>Itération</th>
                <th scope="col" className={headCellClass}><MathText text={\"Correction max $|\\Delta Q|$ (L/s)\"} /></th>
                <th scope="col" className={headCellClass}>Résidu fermeture maille max (m)</th>
              </tr>
            </thead>
            <tbody>
              {solved.history.map((row, index) => (
                <tr key={row.iteration} className={index % 2 === 0 ? 'bg-white dark:bg-slate-900/30' : 'bg-slate-50/70 dark:bg-slate-900/70'}>
                  <th scope="row" className="whitespace-nowrap border-b border-slate-100 px-3 py-2.5 text-left font-semibold text-slate-900 dark:border-slate-800 dark:text-white">{row.iteration}</th>
                  <td className={bodyCellClass}>{fmt(row.maxDeltaQLs, 5)}</td>
                  <td className={bodyCellClass}>{fmt(row.maxLoopClosureM, 5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      )}
    </section>
  );
}
