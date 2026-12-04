import type { CSSProperties } from 'react';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  FileDown,
  Network,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { SavedNetworkStudy } from '../../core/models';
import {
  MeshedNetworkSpec,
  NETWORK_PRESETS,
  solveHardyCrossNetwork,
} from '../../physics/calculations/hardyCross';
import { formatScientific } from '../../physics/units/units';
import { exportNetworkReportToPdf } from '../../services/export/pdfReport';
import { FluidLabSettings } from '../../services/storage/localStore';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';

interface NetworkSolverViewProps {
  savedNetworks: SavedNetworkStudy[];
  settings: FluidLabSettings;
  onSaveNetwork: (study: SavedNetworkStudy) => void;
  onDeleteNetwork: (id: string) => void;
}

function cloneSpec(spec: MeshedNetworkSpec): MeshedNetworkSpec {
  return {
    ...spec,
    nodes: spec.nodes.map((n) => ({ ...n })),
    pipes: spec.pipes.map((p) => ({ ...p })),
    loops: spec.loops.map((l) => ({
      ...l,
      members: l.members.map((m) => ({ ...m })),
    })),
  };
}

export function NetworkSolverView({
  savedNetworks,
  settings,
  onSaveNetwork,
  onDeleteNetwork,
}: NetworkSolverViewProps) {
  const [network, setNetwork] = useState<MeshedNetworkSpec>(() => cloneSpec(NETWORK_PRESETS[0]));
  const [activePresetId, setActivePresetId] = useState<string>(NETWORK_PRESETS[0].id);
  const [resultTab, setResultTab] = useState<'pipes' | 'nodes' | 'iterations'>('pipes');
  const [showFluidTemp, setShowFluidTemp] = useState(false);

  const solved = useMemo(
    () =>
      solveHardyCrossNetwork({
        ...network,
        gravity: settings.gravity,
      }),
    [network, settings.gravity]
  );

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const handleLoadPreset = (presetId: string) => {
    const found = NETWORK_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setNetwork(cloneSpec({ ...found, gravity: settings.gravity }));
  };

  const handleLoadSaved = (saved: SavedNetworkStudy) => {
    setActivePresetId(saved.id);
    setNetwork(cloneSpec(saved.spec));
  };

  const handleSaveCurrent = () => {
    const id = activePresetId.startsWith('saved_net_')
      ? activePresetId
      : `saved_net_${Date.now()}`;
    setActivePresetId(id);
    onSaveNetwork({
      id,
      name: network.name,
      updatedAt: new Date().toISOString(),
      spec: cloneSpec({ ...network, gravity: settings.gravity }),
    });
  };

  const updateNode = (
    nodeId: string,
    patch: Partial<{ elevationM: number; demandLs: number; fixedHeadM: number }>
  ) => {
    setNetwork((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
    }));
  };

  const updatePipe = (
    pipeId: string,
    patch: Partial<{ lengthM: number; diameterMm: number; roughnessMm: number; kSingular: number }>
  ) => {
    setNetwork((prev) => ({
      ...prev,
      pipes: prev.pipes.map((p) => (p.id === pipeId ? { ...p, ...patch } : p)),
    }));
  };

  // Map normalized node coords (10..90) into SVG viewBox (600 x 300)
  const toSvgX = (x: number) => 55 + ((x - 10) / 80) * 490;
  const toSvgY = (y: number) => 46 + ((y - 10) / 80) * 208;
  const nodeById = new Map(solved.nodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Solveur de réseaux maillés (Méthode de Hardy–Cross)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Équilibrage itératif multi-mailles (Kirchhoff + Darcy–Weisbach / Colebrook–White), pressions nodales et bilan de convergence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleLoadPreset(NETWORK_PRESETS[0].id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={handleSaveCurrent}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Enregistrer dans le projet</span>
          </button>
          <button
            type="button"
            onClick={() => exportNetworkReportToPdf(network, solved, settings)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Note de calcul PDF</span>
          </button>
        </div>
      </div>

      {/* Presets & Saved Networks Switcher */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <span className="text-xs font-medium text-slate-500 px-1">Topologies :</span>
        {NETWORK_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleLoadPreset(preset.id)}
            className={`px-3 py-1.5 text-xs rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
              activePresetId === preset.id
                ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 font-medium'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400'
            }`}
          >
            {preset.name}
          </button>
        ))}

        {savedNetworks.map((saved) => (
          <div key={saved.id} className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleLoadSaved(saved)}
              className={`px-3 py-1.5 text-xs rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                activePresetId === saved.id
                  ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 font-medium'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400'
              }`}
            >
              {saved.name}
            </button>
            <button
              type="button"
              aria-label={`Supprimer ${saved.name}`}
              onClick={() => onDeleteNetwork(saved.id)}
              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Hardy–Cross Governing Equations */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <MathFormula
          latex="\sum_{\text{nœud}} Q = 0, \qquad \sum_{\text{maille}} \Delta H = 0, \qquad \Delta Q = -\frac{\sum_i h_{f,i}}{2\sum_i \left|h_{f,i}/Q_i\right|}"
          block
          align="left"
          caption="Lois de Kirchhoff hydrauliques et correction itérative de Hardy–Cross"
          copyable
        />
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">État Hardy–Cross</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            {solved.converged ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Convergé</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Partiel</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Itérations</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {solved.iterations}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Fermeture boucle max</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">
            {fmt(solved.maxLoopResidualM, 4)} m
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Bilan masse Kirchhoff</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {fmt(solved.maxMassResidualLs, 4)} L/s
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Demande totale</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {fmt(solved.totalDemandLs, 1)} L/s
          </div>
        </div>
      </div>

      {solved.warnings.length > 0 && (
        <div className="space-y-2">
          {solved.warnings.map((w, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 px-4 py-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Interactive Topological SVG & Fluid Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Schéma topologique équilibré · {network.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <MathText text={"Sens d’écoulement réel après équilibrage, débits $Q$ (L/s) et pression nodale (mCE)"} />
              </p>
            </div>
            <span className="text-xs font-mono text-sky-700 dark:text-sky-400">
              {network.fluidName} · <MathFormula latex="g" /> = {settings.gravity} m/s²
            </span>
          </div>

          <svg
            viewBox="0 0 600 300"
            role="img"
            aria-label="Schéma hydraulique du réseau maillé équilibré par Hardy-Cross"
            className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <defs>
              <marker
                id="hc-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0284c7" />
              </marker>
            </defs>

            {/* Pipes */}
            {solved.pipes.map((p) => {
              const from = nodeById.get(p.fromNodeId);
              const to = nodeById.get(p.toNodeId);
              if (!from || !to) return null;
              const x1 = toSvgX(from.x);
              const y1 = toSvgY(from.y);
              const x2 = toSvgX(to.x);
              const y2 = toSvgY(to.y);
              const forward = p.flowLs >= 0;
              const sx = forward ? x1 : x2;
              const sy = forward ? y1 : y2;
              const ex = forward ? x2 : x1;
              const ey = forward ? y2 : y1;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const arrowEndX = sx + (ex - sx) * 0.62;
              const arrowEndY = sy + (ey - sy) * 0.62;
              const dur = `${Math.max(0.45, Math.min(2.6, 2.2 / Math.max(0.25, p.velocityMs))).toFixed(2)}s`;

              return (
                <g key={p.id}>
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke="#cbd5e1"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke="#0284c7"
                    strokeWidth="2.4"
                    className="fluid-stream-line"
                    style={{ '--flow-duration': dur } as CSSProperties}
                  />
                  <line
                    x1={sx + (ex - sx) * 0.45}
                    y1={sy + (ey - sy) * 0.45}
                    x2={arrowEndX}
                    y2={arrowEndY}
                    stroke="#0284c7"
                    strokeWidth="2"
                    markerEnd="url(#hc-arrow)"
                  />
                  <rect
                    x={mx - 36}
                    y={my - 11}
                    width="72"
                    height="20"
                    rx="4"
                    fill="#ffffff"
                    stroke="#cbd5e1"
                    strokeWidth="1"
                  />
                  <text
                    x={mx}
                    y={my + 2.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#0f172a"
                    className="font-mono font-semibold"
                  >
                    {p.id} · {fmt(p.absFlowLs, 1)} L/s
                  </text>
                </g>
              );
            })}

            {/* Nodes */}
            {solved.nodes.map((n) => {
              const cx = toSvgX(n.x);
              const cy = toSvgY(n.y);
              const isAlert = n.pressureHeadM < 0;
              const fill = n.isFixedHead
                ? '#0284c7'
                : isAlert
                  ? '#dc2626'
                  : '#0f172a';
              return (
                <g key={n.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={n.isFixedHead ? 15 : 13}
                    fill={fill}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#ffffff"
                    className="font-mono font-bold"
                  >
                    {n.id}
                  </text>
                  <text
                    x={cx}
                    y={cy - 20}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={isAlert ? '#dc2626' : '#0369a1'}
                    className="font-mono font-semibold"
                  >
                    p = {fmt(n.pressureHeadM, 1)} mCE
                  </text>
                  <text
                    x={cx}
                    y={cy + 27}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#64748b"
                    className="font-mono"
                  >
                    {n.isFixedHead ? `H₀=${fmt(n.headM, 1)} m` : `q=${fmt(n.demandLs, 1)} L/s`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Network Metadata & Nodes Editor */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-sky-600" />
              <span>Propriétés du réseau & Nœuds</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowFluidTemp((v) => !v)}
              className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              <MathText text={showFluidTemp ? 'Masquer fluide $f(T)$' : 'Ajuster fluide $f(T)$'} />
            </button>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Nom de l’étude réseau</label>
            <input
              type="text"
              value={network.name}
              onChange={(e) => setNetwork((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          {showFluidTemp && (
            <FluidTemperaturePicker
              compact
              onApplyFluid={(f) =>
                setNetwork((prev) => ({
                  ...prev,
                  fluidName: f.name,
                  fluidDensityKgM3: f.densityKgM3,
                  fluidViscosityPaS: f.dynamicViscosityPaS,
                }))
              }
            />
          )}

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 px-2">Nœud</th>
                  <th className="py-2 px-2"><MathText text={"Cote $z$ (m)"} /></th>
                  <th className="py-2 px-2"><MathText text={"Demande $q$ (L/s)"} /></th>
                  <th className="py-2 px-2"><MathText text={"Charge $H_0$ (m)"} /></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {network.nodes.map((node) => (
                  <tr key={node.id}>
                    <td className="py-1.5 px-2 font-sans font-medium text-slate-800 dark:text-slate-200">
                      {node.id} · {node.label}
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        step="0.5"
                        value={node.elevationM}
                        onChange={(e) =>
                          updateNode(node.id, { elevationM: Number(e.target.value) || 0 })
                        }
                        className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                      />
                    </td>
                    <td className="p-1">
                      {node.isFixedHead ? (
                        <span className="text-[11px] font-sans text-slate-400">Source libre</span>
                      ) : (
                        <input
                          type="number"
                          step="1"
                          value={node.demandLs}
                          onChange={(e) =>
                            updateNode(node.id, { demandLs: Number(e.target.value) || 0 })
                          }
                          className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                        />
                      )}
                    </td>
                    <td className="p-1">
                      {node.isFixedHead ? (
                        <input
                          type="number"
                          step="0.5"
                          value={node.fixedHeadM ?? 40}
                          onChange={(e) =>
                            updateNode(node.id, { fixedHeadM: Number(e.target.value) || 0 })
                          }
                          className="w-16 px-2 py-1 rounded border border-sky-300 dark:border-sky-800 bg-sky-50/40 dark:bg-sky-950/30"
                        />
                      ) : (
                        <span className="text-[11px] font-sans text-slate-400">Calculée</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Editable Pipes Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Paramètres géométriques des conduites
        </h2>
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-2 px-3">Tronçon</th>
                <th className="py-2 px-3">Liaison</th>
                <th className="py-2 px-3"><MathText text={"Longueur $L$ (m)"} /></th>
                <th className="py-2 px-3"><MathText text={"Diamètre $D$ (mm)"} /></th>
                <th className="py-2 px-3"><MathText text={"Rugosité $\\varepsilon$ (mm)"} /></th>
                <th className="py-2 px-3"><MathText text={"Singularités $\\sum K$"} /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
              {network.pipes.map((pipe) => (
                <tr key={pipe.id}>
                  <td className="py-1.5 px-3 font-semibold text-slate-900 dark:text-white">
                    {pipe.id}
                  </td>
                  <td className="py-1.5 px-3 text-slate-500">
                    {pipe.fromNodeId} → {pipe.toNodeId}
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={1}
                      step="10"
                      value={pipe.lengthM}
                      onChange={(e) =>
                        updatePipe(pipe.id, { lengthM: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={10}
                      step="5"
                      value={pipe.diameterMm}
                      onChange={(e) =>
                        updatePipe(pipe.id, { diameterMm: Math.max(10, Number(e.target.value) || 20) })
                      }
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={pipe.roughnessMm}
                      onChange={(e) =>
                        updatePipe(pipe.id, { roughnessMm: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={pipe.kSingular}
                      onChange={(e) =>
                        updatePipe(pipe.id, { kSingular: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Results Switcher & Tables */}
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
                onClick={() => setResultTab(t.id)}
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
            <MathText text={"Darcy–Weisbach + Colebrook–White · Tolérance $10^{-4}$ L/s"} />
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
                      {n.id} · {n.label}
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
    </div>
  );
}
