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
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';
import { NetworkTopologySvg } from './NetworkTopologySvg';
import { NetworkResultsTables } from './NetworkResultsTables';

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
  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>({});

  const setFieldValid = (key: string, valid: boolean) =>
    setInvalidFields((prev) =>
      Boolean(prev[key]) === !valid ? prev : { ...prev, [key]: !valid }
    );
  const hasInvalidInput = Object.values(invalidFields).some(Boolean);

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
    setInvalidFields({});
    setActivePresetId(found.id);
    setNetwork(cloneSpec({ ...found, gravity: settings.gravity }));
  };

  const handleLoadSaved = (saved: SavedNetworkStudy) => {
    setInvalidFields({});
    setActivePresetId(saved.id);
    setNetwork(cloneSpec(saved.spec));
  };

  const handleSaveCurrent = () => {
    if (hasInvalidInput) return;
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
            disabled={hasInvalidInput}
            onClick={handleSaveCurrent}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Enregistrer dans le projet</span>
          </button>
          <button
            type="button"
            disabled={hasInvalidInput}
            onClick={() => exportNetworkReportToPdf(network, solved, settings)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 disabled:opacity-50 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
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

      {hasInvalidInput && (
        <div
          role="alert"
          className="flex items-start gap-2 px-4 py-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs font-medium text-rose-800 dark:text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Calcul suspendu : corrigez les valeurs surlignées avant de relancer l’équilibrage Hardy–Cross.</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">État Hardy–Cross</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            {hasInvalidInput ? (
              <>
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Saisie invalide</span>
              </>
            ) : solved.converged ? (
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
          <div className="text-xs text-slate-500 dark:text-slate-400">Itérations</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {hasInvalidInput ? '—' : solved.iterations}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Fermeture boucle max</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">
            {hasInvalidInput ? '—' : `${fmt(solved.maxLoopResidualM, 4)} m`}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Bilan masse Kirchhoff</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {hasInvalidInput ? '—' : `${fmt(solved.maxMassResidualLs, 4)} L/s`}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Demande totale</div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {hasInvalidInput ? '—' : `${fmt(solved.totalDemandLs, 1)} L/s`}
          </div>
        </div>
      </div>

      {!hasInvalidInput && solved.warnings.length > 0 && (
        <div className="space-y-2">
          {solved.warnings.map((w, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 px-4 py-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <MathText text={w} />
            </div>
          ))}
        </div>
      )}

      {/* Interactive Topological SVG & Fluid Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <NetworkTopologySvg
          network={network}
          solved={solved}
          gravity={settings.gravity}
          fmt={fmt}
        />

        {/* Network Metadata & Nodes Editor */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-sky-600" />
              <span>Propriétés du réseau &amp; Nœuds</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowFluidTemp((v) => !v)}
              className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              <MathText text={showFluidTemp ? 'Masquer fluide $f(T)$' : 'Ajuster fluide $f(T)$'} />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="net-study-name" className="block text-xs text-slate-500 mb-1">Nom de l’étude réseau</label>
              <input
                id="net-study-name"
                type="text"
                value={network.name}
                onChange={(e) => setNetwork((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label htmlFor="net-fluid-name" className="block text-xs text-slate-500 mb-1">Fluide</label>
                <input
                  id="net-fluid-name"
                  type="text"
                  value={network.fluidName}
                  onChange={(e) => setNetwork((prev) => ({ ...prev, fluidName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>
              <div>
                <label htmlFor="net-fluid-rho" className="block text-xs text-slate-500 mb-1">
                  <MathText text={"Masse vol. $\\rho$ (kg/m³)"} />
                </label>
                <ValidatedNumberInput
                  id="net-fluid-rho"
                  label="Masse volumique"
                  unit="kg/m³"
                  strictlyPositive
                  value={network.fluidDensityKgM3}
                  onValidityChange={(ok) => setFieldValid('rho', ok)}
                  onValidChange={(val) =>
                    setNetwork((prev) => ({ ...prev, fluidDensityKgM3: val }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums text-xs"
                />
              </div>
              <div>
                <label htmlFor="net-fluid-mu" className="block text-xs text-slate-500 mb-1">
                  <MathText text={"Viscosité $\\mu$ (mPa·s)"} />
                </label>
                <ValidatedNumberInput
                  id="net-fluid-mu"
                  label="Viscosité"
                  unit="mPa·s"
                  min={0.01}
                  value={Number((network.fluidViscosityPaS * 1000).toFixed(3))}
                  onValidityChange={(ok) => setFieldValid('mu', ok)}
                  onValidChange={(val) =>
                    setNetwork((prev) => ({ ...prev, fluidViscosityPaS: val / 1000 }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums text-xs"
                />
              </div>
            </div>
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
                      {node.id} — {node.label}
                    </td>
                    <td className="p-1">
                      <ValidatedNumberInput
                        ariaLabel={`Cote z (m) du nœud ${node.id}`}
                        label="Cote"
                        unit="m"
                        value={node.elevationM}
                        onValidityChange={(ok) => setFieldValid(`node-z-${node.id}`, ok)}
                        onValidChange={(val) => updateNode(node.id, { elevationM: val })}
                        className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                      />
                    </td>
                    <td className="p-1">
                      {node.isFixedHead ? (
                        <span className="text-xs font-sans text-slate-400">Source libre</span>
                      ) : (
                        <ValidatedNumberInput
                          ariaLabel={`Demande q (L/s) du nœud ${node.id}`}
                          label="Demande"
                          unit="L/s"
                          value={node.demandLs}
                          onValidityChange={(ok) => setFieldValid(`node-q-${node.id}`, ok)}
                          onValidChange={(val) => updateNode(node.id, { demandLs: val })}
                          className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                        />
                      )}
                    </td>
                    <td className="p-1">
                      {node.isFixedHead ? (
                        <ValidatedNumberInput
                          ariaLabel={`Charge imposée H₀ (m) du nœud ${node.id}`}
                          label="Charge H₀"
                          unit="m"
                          value={node.fixedHeadM ?? 40}
                          onValidityChange={(ok) => setFieldValid(`node-h-${node.id}`, ok)}
                          onValidChange={(val) => updateNode(node.id, { fixedHeadM: val })}
                          className="w-16 px-2 py-1 rounded border border-sky-300 dark:border-sky-800 bg-sky-50/40 dark:bg-sky-950/30"
                        />
                      ) : (
                        <span className="text-xs font-sans text-slate-400">Calculée</span>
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
                    <ValidatedNumberInput
                      ariaLabel={`Longueur L (m) du tronçon ${pipe.id}`}
                      label="Longueur"
                      unit="m"
                      min={1}
                      value={pipe.lengthM}
                      onValidityChange={(ok) => setFieldValid(`pipe-l-${pipe.id}`, ok)}
                      onValidChange={(val) => updatePipe(pipe.id, { lengthM: val })}
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                  <td className="p-1.5">
                    <ValidatedNumberInput
                      ariaLabel={`Diamètre D (mm) du tronçon ${pipe.id}`}
                      label="Diamètre"
                      unit="mm"
                      min={10}
                      value={pipe.diameterMm}
                      onValidityChange={(ok) => setFieldValid(`pipe-d-${pipe.id}`, ok)}
                      onValidChange={(val) => updatePipe(pipe.id, { diameterMm: val })}
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                  <td className="p-1.5">
                    <ValidatedNumberInput
                      ariaLabel={`Rugosité ε (mm) du tronçon ${pipe.id}`}
                      label="Rugosité"
                      unit="mm"
                      nonNegative
                      value={pipe.roughnessMm}
                      onValidityChange={(ok) => setFieldValid(`pipe-eps-${pipe.id}`, ok)}
                      onValidChange={(val) => updatePipe(pipe.id, { roughnessMm: val })}
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                  <td className="p-1.5">
                    <ValidatedNumberInput
                      ariaLabel={`Singularités K du tronçon ${pipe.id}`}
                      label="Singularités"
                      nonNegative
                      value={pipe.kSingular}
                      onValidityChange={(ok) => setFieldValid(`pipe-k-${pipe.id}`, ok)}
                      onValidChange={(val) => updatePipe(pipe.id, { kSingular: val })}
                      className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {!hasInvalidInput && (
        <NetworkResultsTables
          resultTab={resultTab}
          onChangeResultTab={setResultTab}
          solved={solved}
          fmt={fmt}
        />
      )}
    </div>
  );
}
