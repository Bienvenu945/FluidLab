import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Info,
  Mail,
  Network,
  Search,
  X,
} from 'lucide-react';
import { BIBLIOGRAPHIC_REGISTRY } from '../../data/formulas/libraryData';
import { EXERCISES_BANK } from '../../data/exercises/exercisesData';
import { calculateHeadLoss } from '../../physics/calculations/engine';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { CalculatorToolId } from '../../physics/types';
import { formatScientific } from '../../physics/units/units';
import {
  normalizeRagText,
  searchLocalFluidKnowledge,
} from '../../services/rag/localRag';
import { FluidLabState, getActiveProject } from '../../services/storage/localStore';
import { NavSectionId } from '../../components/layout/AppShell';
import { MathFormula } from '../../components/scientific/MathFormula';

interface DashboardViewProps {
  state: FluidLabState;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: 'hydrostatics' | 'pipe_flow' | 'bernoulli' | 'venturi') => void;
  onOpenLibraryEntry: (entryId: string) => void;
  onOpenCommandPalette?: () => void;
}

const QUICK_CALCULATORS: Array<{
  id: CalculatorToolId;
  title: string;
  equationLatex: string;
  description: string;
}> = [
  {
    id: 'head_loss',
    title: 'Pertes de charge (Colebrook)',
    equationLatex: 'h_f = f\\,\\frac{L}{D}\\,\\frac{v^{2}}{2g}',
    description: 'Régime laminaire/turbulent, singularités ΣK et Δp.',
  },
  {
    id: 'parallel_pipes',
    title: 'Conduites en parallèle',
    equationLatex: '\\Delta H_1(Q_1) = \\Delta H_2(Q_2)',
    description: 'Répartition du débit entre 2 branches à nœuds communs.',
  },
  {
    id: 'npsha',
    title: 'NPSHa & Cavitation',
    equationLatex: '\\mathrm{NPSHa} = \\frac{p_{\\text{atm}} - p_v}{\\rho g} + z - h_f',
    description: 'Vérification de la marge de cavitation à l’aspiration.',
  },
  {
    id: 'pitot',
    title: 'Tube de Pitot / Prandtl',
    equationLatex: 'v = C_p\\sqrt{\\frac{2\\,\\Delta p}{\\rho}}',
    description: 'Mesure de vitesse locale (ISO 3966).',
  },
  {
    id: 'orifice',
    title: 'Diaphragme ISO 5167-2',
    equationLatex: 'Q = C_d\\,A_2\\sqrt{\\frac{2\\,\\Delta p}{\\rho\\,(1-\\beta^{4})}}',
    description: 'Débitmètre à orifice et perte de pression permanente.',
  },
  {
    id: 'bernoulli',
    title: 'Théorème de Bernoulli',
    equationLatex: '\\frac{p}{\\rho g} + \\frac{v^{2}}{2g} + z = H',
    description: 'Bilan de charge mécanique entre deux sections.',
  },
];

export function DashboardView({
  state,
  onNavigate,
  onOpenCalculatorTool,
  onOpenLabExperiment,
  onOpenLibraryEntry,
  onOpenCommandPalette,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAbout, setShowAbout] = useState(false);

  // Live Hydraulic Micro-Simulator state
  const [simFluidId, setSimFluidId] = useState('water_20');
  const [simRoughnessId, setSimRoughnessId] = useState('steel_new');
  const [simDiameterMm, setSimDiameterMm] = useState(100);
  const [simFlowLs, setSimFlowLs] = useState(14);

  const activeProject = getActiveProject(state);
  const fmt = (v: number, d = state.settings.decimals) =>
    formatScientific(v, d, state.settings.useFrenchComma);

  useEffect(() => {
    if (!showAbout) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAbout(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout]);

  const simFluid = FLUID_PRESETS.find((f) => f.id === simFluidId) || FLUID_PRESETS[0];
  const simRoughness = ROUGHNESS_PRESETS.find((r) => r.id === simRoughnessId) || ROUGHNESS_PRESETS[1];

  const liveSim = useMemo(() => {
    const res = calculateHeadLoss({
      density: simFluid.density,
      densityUnit: 'kg/m3',
      viscosity: simFluid.dynamicViscosity,
      viscosityUnit: 'Pa.s',
      diameter: simDiameterMm,
      diameterUnit: 'mm',
      length: 100,
      lengthUnit: 'm',
      roughness: simRoughness.roughnessMeters * 1000,
      roughnessUnit: 'mm_r',
      flowRate: simFlowLs,
      flowRateUnit: 'L/s',
      kSingular: 0,
      gravity: state.settings.gravity,
    });
    if (!res.ok) return null;
    const fVal = res.data.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
    const reVal = res.data.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
    const vVal = (simFlowLs / 1000) / ((Math.PI * Math.pow(simDiameterMm / 1000, 2)) / 4);
    const hfPer100m = res.data.primaryResult.value;
    const regime = reVal < 2300 ? 'Laminaire' : reVal < 4000 ? 'Transition' : 'Turbulent';
    const speedClass = vVal < 0.9 ? 'flow-slow' : vVal < 2.4 ? 'flow-med' : 'flow-fast';
    return { fVal, reVal, vVal, hfPer100m, regime, speedClass };
  }, [simFluid, simRoughness, simDiameterMm, simFlowLs, state.settings.gravity]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return null;

    const ragHits = searchLocalFluidKnowledge(q, {
      customSources: state.customSources,
      project: activeProject,
      limit: 6,
    });

    const normQ = normalizeRagText(q);
    const exercises = normQ
      ? EXERCISES_BANK.filter((ex) =>
          normalizeRagText(`${ex.title} ${ex.chapterTitle} ${ex.statement}`).includes(normQ)
        ).slice(0, 3)
      : [];

    return { ragHits, exercises };
  }, [searchQuery, state.customSources, activeProject]);

  return (
    <div className="space-y-8">
      {/* Steel-Blue Interactive Home Cockpit (Balanced 2-Column Hero) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 space-y-6 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Engineering Entry & Unified Search */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-[#0066CC] dark:text-sky-400">
                Laboratoire numérique · {activeProject.name}
              </div>
              <div className="flex items-center gap-2">
                {onOpenCommandPalette && (
                  <button
                    type="button"
                    onClick={onOpenCommandPalette}
                    className="press inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                    <span>Palette</span>
                    <kbd className="hidden md:inline font-mono text-[10px] text-slate-500 dark:text-slate-400">Ctrl+K</kbd>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAbout(true)}
                  className="press inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                  <span>À propos</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Aujourd’hui dans FLUIDLAB
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Dimensionnez vos conduites, équilibrez des réseaux maillés Hardy–Cross, tracez le point de fonctionnement de vos pompes et générez vos notes de calcul PDF hors ligne.
              </p>
            </div>

            {/* Quick Resume Shortcuts */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenCalculatorTool('head_loss')}
                className="press inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Calculateur SI</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('networks')}
                className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-sky-400 text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Network className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                <span>Réseaux Hardy–Cross</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLabExperiment('pipe_flow')}
                className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-sky-400 text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                <span>Banc 1D & Moody</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pumps')}
                className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-sky-400 text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gauge className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                <span>Pompes H(Q)</span>
              </button>
            </div>

            {/* Unified RAG Search */}
            <div className="pt-1">
              <label htmlFor="global-search" className="sr-only">
                Rechercher dans la base documentaire locale et le projet actif
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="global-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Recherche documentaire & projet : cavitation, Moody, Hardy-Cross…"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Hydraulic Micro-Simulator with "Débit Vivant" conduit */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Simulateur express de conduite (100 m)
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Darcy–Weisbach + Colebrook–White en direct
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLabExperiment('pipe_flow')}
                className="press text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Banc 1D →
              </button>
            </div>

            {/* Live Hydraulic Flow Strip ("Débit vivant") */}
            {liveSim && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Écoulement en direct
                  </span>
                  <span
                    className={`font-semibold ${
                      liveSim.regime === 'Laminaire'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : liveSim.regime === 'Transition'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#0066CC] dark:text-sky-400'
                    }`}
                  >
                    Régime {liveSim.regime.toLowerCase()}
                  </span>
                </div>
                <svg
                  viewBox="0 0 320 44"
                  className="w-full h-9 block"
                  role="img"
                  aria-label={`Animation du régime ${liveSim.regime} à ${fmt(liveSim.vVal, 2)} m/s`}
                >
                  <rect
                    x="2"
                    y="5"
                    width="316"
                    height="34"
                    rx="8"
                    className="fill-sky-50 dark:fill-slate-950 stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="1.5"
                  />
                  {liveSim.regime === 'Laminaire' ? (
                    <>
                      <path
                        d="M 10 14 L 310 14"
                        fill="none"
                        className={`stroke-emerald-600 dark:stroke-emerald-400 fluid-stream-line ${liveSim.speedClass}`}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 22 L 310 22"
                        fill="none"
                        className={`stroke-[#0066CC] dark:stroke-sky-400 fluid-stream-line ${liveSim.speedClass}`}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 30 L 310 30"
                        fill="none"
                        className={`stroke-emerald-600 dark:stroke-emerald-400 fluid-stream-line ${liveSim.speedClass}`}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        d="M 10 14 Q 45 9 80 14 T 150 14 T 220 14 T 290 14 L 310 14"
                        fill="none"
                        className={`stroke-sky-600 dark:stroke-sky-400 fluid-stream-line ${liveSim.speedClass}`}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 22 Q 45 27 80 22 T 150 22 T 220 22 T 290 22 L 310 22"
                        fill="none"
                        className={`${
                          liveSim.regime === 'Transition'
                            ? 'stroke-amber-600 dark:stroke-amber-400'
                            : 'stroke-[#0066CC] dark:stroke-sky-300'
                        } fluid-stream-line ${liveSim.speedClass}`}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 30 Q 45 25 80 30 T 150 30 T 220 30 T 290 30 L 310 30"
                        fill="none"
                        className={`stroke-sky-600 dark:stroke-sky-400 fluid-stream-line ${liveSim.speedClass}`}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </>
                  )}
                </svg>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label htmlFor="sim-fluid" className="block text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  Fluide
                </label>
                <select
                  id="sim-fluid"
                  value={simFluidId}
                  onChange={(e) => setSimFluidId(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {FLUID_PRESETS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sim-roughness" className="block text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  Matériau
                </label>
                <select
                  id="sim-roughness"
                  value={simRoughnessId}
                  onChange={(e) => setSimRoughnessId(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {ROUGHNESS_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.material}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="sim-diameter" className="text-slate-700 dark:text-slate-300">
                    Diamètre D
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-[#0066CC] dark:text-sky-400">
                    {simDiameterMm} mm
                  </span>
                </div>
                <input
                  id="sim-diameter"
                  type="range"
                  min={25}
                  max={300}
                  step={5}
                  value={simDiameterMm}
                  onChange={(e) => setSimDiameterMm(Number(e.target.value))}
                  className="w-full accent-[#0066CC] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="sim-flow" className="text-slate-700 dark:text-slate-300">
                    Débit Q
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-[#0066CC] dark:text-sky-400">
                    {simFlowLs.toFixed(1).replace('.', state.settings.useFrenchComma ? ',' : '.')} L/s
                  </span>
                </div>
                <input
                  id="sim-flow"
                  type="range"
                  min={1}
                  max={60}
                  step={0.5}
                  value={simFlowLs}
                  onChange={(e) => setSimFlowLs(Number(e.target.value))}
                  className="w-full accent-[#0066CC] cursor-pointer"
                />
              </div>
            </div>

            {liveSim && (
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono tabular-nums text-xs">
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="font-sans text-[11px] text-slate-600 dark:text-slate-300">Vitesse moyenne v</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {fmt(liveSim.vVal, 2)} m/s
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="font-sans text-[11px] text-slate-600 dark:text-slate-300">Reynolds · Régime</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {Math.round(liveSim.reVal).toLocaleString('fr-FR')} ·{' '}
                    <span className="font-sans text-xs text-[#0066CC] dark:text-sky-400">{liveSim.regime}</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="font-sans text-[11px] text-slate-600 dark:text-slate-300">Perte linéaire (100 m)</div>
                  <div className="text-sm font-bold text-[#0066CC] dark:text-sky-400">
                    {fmt(liveSim.hfPer100m, 2)} mCE
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="font-sans text-[11px] text-slate-600 dark:text-slate-300">Frottement Moody f</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {fmt(liveSim.fVal, 4)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Unified Local RAG Search Results Panel */}
        {searchResults && (
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recherche documentaire & projet (RAG locale) pour « {searchQuery} »
              </h2>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="press text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Effacer
              </button>
            </div>

            {searchResults.ragHits.length === 0 && searchResults.exercises.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Aucun passage, fluide ou donnée de projet ne correspond à cette recherche.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.ragHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => {
                      if (hit.entryId) onOpenLibraryEntry(hit.entryId);
                      else if (hit.opensPumpModule) onNavigate('pumps');
                      else if (hit.calculatorTool) onOpenCalculatorTool(hit.calculatorTool);
                      else onNavigate('library');
                    }}
                    className="press text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="truncate">{hit.subtitle}</span>
                        <span className="font-mono px-1.5 py-0.5 rounded bg-sky-100/80 dark:bg-sky-950 text-[#0066CC] dark:text-sky-300 shrink-0">
                          {hit.score} %
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {hit.title}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {hit.excerpt}
                      </p>
                      {hit.formulaLatex && (
                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto text-xs">
                          <MathFormula latex={hit.formulaLatex} />
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {hit.citations[0] || hit.provenanceLabel}
                    </div>
                  </button>
                ))}
                {searchResults.exercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onNavigate('exercises')}
                    className="press text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">Application · {ex.difficulty}</div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {ex.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {ex.statement}
                      </p>
                    </div>
                    <div className="text-[11px] text-[#0066CC] dark:text-sky-400 font-medium">
                      Ouvrir dans Exercices →
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Active Project Quantitative Summary */}
      <section aria-label="État réel du projet actif">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Jeux de données (CSV/XLSX)
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {activeProject.datasets.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('datasets')}
                className="press text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Importer / tracer
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Pompes & Réseaux maillés
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {activeProject.pumpStudies.length} / {activeProject.networkStudies?.length ?? 0}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('networks')}
                className="press text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Ouvrir réseaux
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Calculs SI tracés
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {activeProject.calculations.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="press text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Gérer projets
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Rapports & Sources vérifiées
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {state.tpReports.length} / {BIBLIOGRAPHIC_REGISTRY.length + state.customSources.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('tp')}
                className="press text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Ouvrir rapports
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Engineering Workflows */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Données & Qualité CSV/XLSX',
            desc: 'Importer des mesures, détecter unités, valeurs manquantes et doublons, tracer et ajuster.',
            icon: Database,
            action: () => onNavigate('datasets'),
            cta: 'Ouvrir l’atelier données',
          },
          {
            title: 'Réseaux maillés (Hardy–Cross)',
            desc: 'Équilibrage multi-mailles Darcy–Weisbach, sens d’écoulement, pressions nodales et note PDF.',
            icon: Network,
            action: () => onNavigate('networks'),
            cta: 'Ouvrir le solveur réseau',
          },
          {
            title: 'Machines hydrauliques & Pompes',
            desc: 'Courbes H(Q), P(Q), η(Q), NPSHr, intersection réseau, affinité N/D, série/parallèle.',
            icon: Gauge,
            action: () => onNavigate('pumps'),
            cta: 'Ouvrir le module Pompes',
          },
          {
            title: 'Rapports PDF personnalisés',
            desc: 'Synthèse méthodologique avec votre logo d’établissement, graphiques SVG/Canvas, CSV/XLSX.',
            icon: FileSpreadsheet,
            action: () => onNavigate('tp'),
            cta: 'Créer un rapport',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <Icon className="w-5 h-5 text-[#0066CC] dark:text-sky-400 mb-2.5" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{card.title}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
              </div>
              <button
                type="button"
                onClick={card.action}
                className="press inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#0066CC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </section>

      {/* Deterministic Calculators Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Outils de calcul scientifique (12 modèles SI + f(T))
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Moteur déterministe avec propriétés thermophysiques selon T, diagramme de Moody et schémas animés
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="press inline-flex items-center gap-1.5 text-xs font-medium text-[#0066CC] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Tous les outils</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {QUICK_CALCULATORS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenCalculatorTool(tool.id)}
                className="press text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 bg-slate-50/70 dark:bg-slate-950/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {tool.title}
                  </span>
                  <Calculator className="w-4 h-4 text-[#0066CC] dark:text-sky-400 shrink-0" />
                </div>
                <div className="mt-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto text-xs">
                  <MathFormula latex={tool.equationLatex} />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tool.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Scope & Honest Engineering Limitations */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Info className="w-4 h-4 text-[#0066CC] dark:text-sky-400" />
              <span>Périmètre technique et limites assumées</span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
              <p>
                <strong>Opérationnel :</strong> Hydrostatique, cinématique, Bernoulli, Reynolds, Darcy–Weisbach / Moody complet, 2 branches parallèles, réseaux maillés multi-boucles (Hardy–Cross), fluides f(T) (eau, air, MEG, eau de mer), Venturi, diaphragme (ISO 5167-2), Pitot (ISO 3966), pompes centrifuges H/P/η/NPSH, PDF avec logo utilisateur.
              </p>
              <p>
                <strong>Non implémenté :</strong> Solveur CFD 2D/3D Navier–Stokes maillé, coup de bélier transitoire par méthode des caractéristiques et écoulements compressibles supersoniques.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="press w-full min-h-[40px] flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 text-xs font-medium cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                Consulter les sources & normes ISO
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="press w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
            >
              <FolderKanban className="w-4 h-4" />
              <span>Gérer ou exporter le projet (.json)</span>
            </button>
          </div>
        </div>
      </section>

      {showAbout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fluidlab-about-title"
          onClick={() => setShowAbout(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-medium text-[#0066CC] dark:text-sky-400">
                  À propos de l’application
                </div>
                <h2
                  id="fluidlab-about-title"
                  className="text-xl font-bold text-slate-900 dark:text-white mt-0.5"
                >
                  FLUIDLAB — Suite d’ingénierie des fluides
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                aria-label="Fermer la fenêtre À propos"
                className="press p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                  À quoi sert FLUIDLAB ?
                </h3>
                <p>
                  FLUIDLAB est un environnement professionnel gratuit et hors ligne de mécanique des fluides destiné aux étudiants avancés, enseignants, chercheurs et ingénieurs hydrauliciens. Il permet de travailler sur vos propres relevés, d’exécuter des calculs SI vérifiables et d’analyser des équipements réels.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                  Fonctions principales
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs">
                  <li>
                    <strong>Données réelles :</strong> import/export CSV & XLSX, contrôle qualité (unités, doublons, valeurs manquantes) et sauvegarde locale sans compte (IndexedDB).
                  </li>
                  <li>
                    <strong>Moteur scientifique SI autonome :</strong> 12 calculateurs déterministes (Darcy-Weisbach / Colebrook-White, 2 branches parallèles, Venturi & diaphragme ISO 5167, Pitot ISO 3966, Bernoulli, NPSHa).
                  </li>
                  <li>
                    <strong>Pompes & réseaux Hardy–Cross :</strong> courbes H(Q), P(Q), η(Q), NPSHr, intersection réseau, associations série/parallèle, affinité N/D et export PDF hors ligne.
                  </li>
                  <li>
                    <strong>Recherche documentaire & IA :</strong> bibliothèque sourcée, recherche RAG locale (0 quota) et assistant Gemini optionnel.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Contact & Responsable du projet
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Projet développé par <strong>Bienvenu Kalenga</strong>. Pour signaler une erreur de modèle, proposer une amélioration ou poser une question :
                </p>
                <a
                  href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
                  className="press inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-medium transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>bienvenukalenga07@gmail.com</span>
                </a>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="press min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
