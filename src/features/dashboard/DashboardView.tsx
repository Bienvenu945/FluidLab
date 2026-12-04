import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronRight,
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
import { motion, useReducedMotion } from 'motion/react';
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
import { MathFormula, MathText } from '../../components/scientific/MathFormula';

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
    description: 'Régime laminaire/turbulent, singularités $\\sum K$ et $\\Delta p$.',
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

const STREAM_PARTICLES = [
  { id: 'p1', laneY: 20, radialFactor: 1.28, phase: 0, waveAmp: 4.5, radius: 2.3 },
  { id: 'p2', laneY: 20, radialFactor: 1.28, phase: 0.5, waveAmp: -4, radius: 2.1 },
  { id: 'p3', laneY: 34, radialFactor: 0.9, phase: 0.12, waveAmp: 5.5, radius: 2.8 },
  { id: 'p4', laneY: 34, radialFactor: 0.9, phase: 0.45, waveAmp: -5, radius: 2.6 },
  { id: 'p5', laneY: 34, radialFactor: 0.9, phase: 0.78, waveAmp: 4.5, radius: 2.7 },
  { id: 'p6', laneY: 48, radialFactor: 0.9, phase: 0.25, waveAmp: -5.5, radius: 2.8 },
  { id: 'p7', laneY: 48, radialFactor: 0.9, phase: 0.6, waveAmp: 5, radius: 2.6 },
  { id: 'p8', laneY: 48, radialFactor: 0.9, phase: 0.9, waveAmp: -4, radius: 2.7 },
  { id: 'p9', laneY: 62, radialFactor: 1.28, phase: 0.3, waveAmp: 4, radius: 2.2 },
  { id: 'p10', laneY: 62, radialFactor: 1.28, phase: 0.72, waveAmp: -4.5, radius: 2.3 },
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
  const prefersReducedMotion = useReducedMotion();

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
    // Base transit duration across the 360px conduit inversely tracks physical velocity v
    const baseDurationSec = Math.max(0.45, Math.min(4.8, 2.2 / Math.max(vVal, 0.25)));
    return { fVal, reVal, vVal, hfPer100m, regime, baseDurationSec };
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
      {/* Editorial Hero Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[14px] font-medium text-[var(--tint)]">
            Laboratoire · {activeProject.name}
          </div>
          <div className="flex items-center gap-2">
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4 text-[var(--tint)]" />
                <span>Palette</span>
                <kbd className="hidden md:inline font-mono text-[12px] text-[var(--label-2)]">Ctrl+K</kbd>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAbout(true)}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Info className="w-4 h-4 text-[var(--tint)]" />
              <span>À propos</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight leading-[1.08] text-[var(--label)]">
            Aujourd’hui dans FLUIDLAB
          </h1>
          <p className="text-[17px] text-[var(--label-2)] leading-snug max-w-2xl">
            Dimensionnez vos conduites, équilibrez vos réseaux Hardy–Cross, analysez vos pompes et générez vos notes de calcul SI hors ligne.
          </p>
        </div>

        {/* Unified RAG Search + Quick Module Triggers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pt-1">
          <div className="lg:col-span-6 relative">
            <label htmlFor="global-search" className="sr-only">
              Rechercher dans la base documentaire locale et le projet actif
            </label>
            <Search className="w-4 h-4 text-[var(--label-2)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="global-search"
              type="search"
              inputMode="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher : cavitation, Moody, Hardy-Cross…"
              className="w-full min-h-[44px] pl-10 pr-4 text-[17px] sm:text-[15px] rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] placeholder:text-[var(--label-2)] focus:outline-none focus:border-[var(--tint)]"
            />
          </div>

          <div className="lg:col-span-6 flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 lg:justify-end">
            <button
              type="button"
              onClick={() => onOpenCalculatorTool('head_loss')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              <span>Calculateur SI</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('networks')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Network className="w-4 h-4 text-[var(--tint)]" />
              <span>Réseaux</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLabExperiment('pipe_flow')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Activity className="w-4 h-4 text-[var(--tint)]" />
              <span>Banc 1D</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pumps')}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gauge className="w-4 h-4 text-[var(--tint)]" />
              <span>Pompes</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Unified Local RAG Search Results */}
      {searchResults && (
        <section className="space-y-2.5" aria-label="Résultats de recherche">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[15px] font-semibold text-[var(--label)]">
              Résultats pour « {searchQuery} »
            </h2>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="press min-h-[44px] px-2 text-[14px] font-medium text-[var(--tint)] cursor-pointer"
            >
              Effacer
            </button>
          </div>

          {searchResults.ragHits.length === 0 && searchResults.exercises.length === 0 ? (
            <div className="group-list p-4 text-[15px] text-[var(--label-2)]">
              Aucun passage, fluide ou donnée de projet ne correspond à cette recherche.
            </div>
          ) : (
            <div className="group-list">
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
                  className="group-row press w-full text-left items-start cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-[13px] text-[var(--label-2)]">
                      <span className="truncate">{hit.subtitle}</span>
                      <span className="font-mono tabular-nums text-[var(--water)] font-semibold shrink-0">
                        {hit.score} %
                      </span>
                    </div>
                    <div className="text-[15px] font-semibold text-[var(--label)]">
                      {hit.title}
                    </div>
                    <p className="text-[14px] text-[var(--label-2)] line-clamp-2">
                      <MathText text={hit.excerpt} />
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)] shrink-0 mt-1" />
                </button>
              ))}
              {searchResults.exercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onNavigate('exercises')}
                  className="group-row press w-full text-left items-start cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[13px] text-[var(--label-2)]">
                      Exercice · {ex.difficulty}
                    </div>
                    <div className="text-[15px] font-semibold text-[var(--label)]">
                      {ex.title}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)] shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Signature Animated Instrument: "Débit vivant" */}
      {liveSim && (
        <section
          aria-label="Débit vivant — Simulateur hydraulique en direct"
          className="bg-[var(--surface)] border border-[var(--separator)] rounded-[16px] overflow-hidden"
        >
          {/* Top Hero Readout + Live Telemetry */}
          <div className="p-5 sm:p-6 border-b border-[var(--separator)] flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--label-2)]">
                <span className="w-2 h-2 rounded-full bg-[var(--water)]" aria-hidden="true" />
                <span>Débit vivant · Darcy–Weisbach &amp; Colebrook–White (100 m)</span>
              </div>
              <div className="flex items-baseline gap-3 flex-wrap pt-1">
                <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-[var(--water)]">
                  {fmt(liveSim.vVal, 2)}
                </span>
                <span className="text-xl font-mono text-[var(--label-2)]">m/s</span>
                <span className="text-[15px] font-medium text-[var(--label)]">
                  · Régime {liveSim.regime.toLowerCase()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 font-mono tabular-nums shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--separator)]">
              <div>
                <div className="font-sans text-[12px] text-[var(--label-2)]">
                  <MathText text={"Reynolds $Re$"} />
                </div>
                <div className="text-[19px] font-bold text-[var(--label)]">
                  {Math.round(liveSim.reVal).toLocaleString('fr-FR')}
                </div>
              </div>
              <div>
                <div className="font-sans text-[12px] text-[var(--label-2)]">
                  <MathText text={"Moody $f$"} />
                </div>
                <div className="text-[19px] font-bold text-[var(--label)]">
                  {fmt(liveSim.fVal, 4)}
                </div>
              </div>
              <div>
                <div className="font-sans text-[12px] text-[var(--label-2)]">Perte 100 m</div>
                <div className="text-[19px] font-bold text-[var(--water)]">
                  {fmt(liveSim.hfPer100m, 2)} <span className="text-[13px] font-normal">mCE</span>
                </div>
              </div>
            </div>
          </div>

          {/* Animated Motion Conduit */}
          <div className="px-4 sm:px-6 py-5 bg-[var(--surface-2)] border-b border-[var(--separator)]">
            <svg
              viewBox="0 0 400 82"
              className="w-full h-24 block"
              role="img"
              aria-label={`Écoulement ${liveSim.regime.toLowerCase()} à ${fmt(liveSim.vVal, 2)} mètres par seconde, Reynolds ${Math.round(liveSim.reVal)}`}
            >
              {/* Pipe interior & 1px wall boundaries */}
              <rect
                x="4"
                y="10"
                width="392"
                height="62"
                rx="10"
                fill="var(--surface)"
                stroke="var(--separator)"
                strokeWidth="1.2"
              />
              <line x1="6" y1="12" x2="394" y2="12" stroke="var(--separator)" strokeWidth="1" />
              <line x1="6" y1="70" x2="394" y2="70" stroke="var(--separator)" strokeWidth="1" />

              {/* Velocity Profile Indicator (Parabolic Laminar vs Flattened Turbulent) */}
              {liveSim.regime === 'Laminaire' ? (
                <path
                  d="M 18 14 Q 44 41 18 68"
                  fill="none"
                  stroke="var(--water)"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
              ) : (
                <path
                  d="M 18 14 L 30 22 L 32 60 L 18 68"
                  fill="none"
                  stroke="var(--water)"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
              )}

              {/* Regime-specific Streamlines */}
              {liveSim.regime === 'Laminaire' ? (
                <>
                  {[20, 34, 48, 62].map((yPos) => (
                    <line
                      key={yPos}
                      x1="14"
                      y1={yPos}
                      x2="386"
                      y2={yPos}
                      stroke="var(--water)"
                      strokeOpacity="0.24"
                      strokeWidth="1.2"
                      strokeDasharray="6 6"
                    />
                  ))}
                </>
              ) : (
                <>
                  {[20, 34, 48, 62].map((yPos, idx) => {
                    const amp = liveSim.regime === 'Transition' ? 2.5 : 5;
                    const sign = idx % 2 === 0 ? 1 : -1;
                    const d = `M 14 ${yPos} Q 54 ${yPos + amp * sign} 94 ${yPos} T 174 ${yPos} T 254 ${yPos} T 334 ${yPos} L 386 ${yPos}`;
                    return (
                      <motion.path
                        key={yPos}
                        d={d}
                        fill="none"
                        stroke="var(--water)"
                        strokeOpacity={liveSim.regime === 'Transition' ? 0.3 : 0.36}
                        strokeWidth="1.3"
                        strokeDasharray="8 6"
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { strokeDashoffset: [28, 0] }
                        }
                        transition={
                          prefersReducedMotion
                            ? undefined
                            : {
                                duration: Math.max(0.28, liveSim.baseDurationSec * 0.45),
                                repeat: Infinity,
                                ease: 'linear',
                              }
                        }
                      />
                    );
                  })}
                </>
              )}

              {/* Flow Particles driven by physical velocity v */}
              {STREAM_PARTICLES.map((pt) => {
                const isLaminar = liveSim.regime === 'Laminaire';
                const particleDuration = isLaminar
                  ? liveSim.baseDurationSec * pt.radialFactor
                  : liveSim.baseDurationSec;
                const staticX = 28 + pt.phase * 344;

                if (prefersReducedMotion) {
                  return (
                    <circle
                      key={pt.id}
                      cx={staticX}
                      cy={pt.laneY}
                      r={pt.radius}
                      fill="var(--water)"
                    />
                  );
                }

                const yKeyframes = isLaminar
                  ? pt.laneY
                  : [
                      pt.laneY,
                      pt.laneY + pt.waveAmp * (liveSim.regime === 'Transition' ? 0.45 : 1),
                      pt.laneY - pt.waveAmp * (liveSim.regime === 'Transition' ? 0.45 : 0.85),
                      pt.laneY,
                    ];

                return (
                  <motion.circle
                    key={`${pt.id}-${liveSim.regime}-${liveSim.baseDurationSec.toFixed(2)}`}
                    r={pt.radius}
                    fill="var(--water)"
                    initial={{ cx: 14, cy: pt.laneY, opacity: 0 }}
                    animate={{
                      cx: [14, 386],
                      cy: yKeyframes,
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      duration: particleDuration,
                      repeat: Infinity,
                      ease: 'linear',
                      delay: -pt.phase * particleDuration,
                      times: [0, 0.08, 0.92, 1],
                    }}
                  />
                );
              })}
            </svg>
          </div>

          {/* Interactive Conduit Controls in Grouped Rows */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--separator)]">
            <div className="lg:col-span-6 divide-y divide-[var(--separator)]">
              <div className="group-row">
                <label htmlFor="sim-fluid" className="text-[15px] font-medium text-[var(--label)]">
                  Fluide
                </label>
                <select
                  id="sim-fluid"
                  value={simFluidId}
                  onChange={(e) => setSimFluidId(e.target.value)}
                  className="min-h-[44px] max-w-[230px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                >
                  {FLUID_PRESETS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="group-row">
                <label htmlFor="sim-roughness" className="text-[15px] font-medium text-[var(--label)]">
                  Matériau
                </label>
                <select
                  id="sim-roughness"
                  value={simRoughnessId}
                  onChange={(e) => setSimRoughnessId(e.target.value)}
                  className="min-h-[44px] max-w-[230px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                >
                  {ROUGHNESS_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.material}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lg:col-span-6 divide-y divide-[var(--separator)]">
              <div className="px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="sim-diameter" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"Diamètre intérieur $D$"} />
                  </label>
                  <span className="font-mono tabular-nums text-[16px] font-semibold text-[var(--tint)]">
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
                  className="w-full min-h-[28px] accent-[var(--water)] cursor-pointer"
                />
              </div>

              <div className="px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="sim-flow" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"Débit volumique $Q$"} />
                  </label>
                  <span className="font-mono tabular-nums text-[16px] font-semibold text-[var(--tint)]">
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
                  className="w-full min-h-[28px] accent-[var(--water)] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Active Project Counters + Core Engineering Workflows (iOS Grouped Lists) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section aria-label="État réel du projet actif" className="lg:col-span-5 space-y-2">
          <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
            Projet actif
          </h2>
          <div className="group-list">
            <button
              type="button"
              onClick={() => onNavigate('datasets')}
              className="group-row press w-full text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[var(--label)]">
                Jeux de données (CSV/XLSX)
              </span>
              <span className="inline-flex items-center gap-2 font-mono tabular-nums text-[17px] font-semibold text-[var(--tint)]">
                {activeProject.datasets.length}
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('networks')}
              className="group-row press w-full text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[var(--label)]">
                Pompes &amp; Réseaux maillés
              </span>
              <span className="inline-flex items-center gap-2 font-mono tabular-nums text-[17px] font-semibold text-[var(--tint)]">
                {activeProject.pumpStudies.length} / {activeProject.networkStudies?.length ?? 0}
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="group-row press w-full text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[var(--label)]">
                Calculs SI tracés
              </span>
              <span className="inline-flex items-center gap-2 font-mono tabular-nums text-[17px] font-semibold text-[var(--tint)]">
                {activeProject.calculations.length}
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tp')}
              className="group-row press w-full text-left cursor-pointer"
            >
              <span className="text-[15px] font-medium text-[var(--label)]">
                Rapports &amp; Sources vérifiées
              </span>
              <span className="inline-flex items-center gap-2 font-mono tabular-nums text-[17px] font-semibold text-[var(--tint)]">
                {state.tpReports.length} / {BIBLIOGRAPHIC_REGISTRY.length + state.customSources.length}
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </span>
            </button>
          </div>
        </section>

        <section aria-label="Ateliers d’ingénierie" className="lg:col-span-7 space-y-2">
          <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
            Ateliers d’ingénierie
          </h2>
          <div className="group-list">
            {[
              {
                title: 'Données & Qualité CSV/XLSX',
                desc: 'Import de mesures, détection d’unités, doublons et tracés.',
                icon: Database,
                action: () => onNavigate('datasets'),
              },
              {
                title: 'Réseaux maillés Hardy–Cross',
                desc: 'Équilibrage multi-mailles Darcy–Weisbach et pressions nodales.',
                icon: Network,
                action: () => onNavigate('networks'),
              },
              {
                title: 'Machines hydrauliques & Pompes',
                desc: 'Courbes $H(Q)$, $P(Q)$, $\\eta(Q)$, $\\mathrm{NPSH}_r$, série/parallèle et affinité.',
                icon: Gauge,
                action: () => onNavigate('pumps'),
              },
              {
                title: 'Rapports PDF personnalisés',
                desc: 'Synthèse méthodologique avec logo utilisateur et exports.',
                icon: FileSpreadsheet,
                action: () => onNavigate('tp'),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.action}
                  className="group-row press w-full text-left cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1 pr-2">
                    <Icon className="w-5 h-5 text-[var(--tint)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[var(--label)]">
                        {item.title}
                      </div>
                      <div className="text-[14px] text-[var(--label-2)]">
                        <MathText text={item.desc} />
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Deterministic Calculators + Honest Scope */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-medium text-[var(--label-2)]">
              Accès direct aux 12 modèles SI
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="press inline-flex items-center gap-1 min-h-[44px] px-2 text-[14px] font-medium text-[var(--tint)] cursor-pointer"
            >
              <span>Tous les outils</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="group-list divide-y divide-[var(--separator)]">
            {QUICK_CALCULATORS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenCalculatorTool(tool.id)}
                className="group-row press w-full text-left flex-col sm:flex-row sm:items-center items-stretch gap-3 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold text-[var(--label)]">
                    {tool.title}
                  </div>
                  <div className="text-[14px] text-[var(--label-2)]">
                    <MathText text={tool.description} />
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="px-2.5 py-1 rounded-lg bg-[var(--surface-2)] border border-[var(--separator)] text-[13px] overflow-x-auto max-w-full">
                    <MathFormula latex={tool.equationLatex} />
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--label-2)] shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 space-y-2">
          <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
            Périmètre technique et limites
          </h2>
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-4">
            <div className="text-[14px] text-[var(--label-2)] space-y-2.5 leading-relaxed">
              <p>
                <strong className="text-[var(--label)]">Opérationnel :</strong>{' '}
                <MathText text={"Hydrostatique, cinématique, Bernoulli, Reynolds, Darcy–Weisbach / Moody, 2 branches parallèles, Hardy–Cross multi-boucles, fluides $f(T)$, Venturi, ISO 5167-2, Pitot ISO 3966, pompes $H/P/\\eta/\\mathrm{NPSH}$, PDF avec logo."} />
              </p>
              <p>
                <strong className="text-[var(--label)]">Non implémenté :</strong> Solveur CFD 2D/3D Navier–Stokes maillé, coup de bélier transitoire et écoulements supersoniques.
              </p>
            </div>

            <div className="group-list">
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--label)]">
                  <BookOpen className="w-4 h-4 text-[var(--tint)]" />
                  <span>Sources &amp; normes ISO</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--tint)]">
                  <FolderKanban className="w-4 h-4" />
                  <span>Gérer ou exporter (.json)</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--label-2)]" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* About Modal */}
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
            className="w-full max-w-xl rounded-[16px] border border-[var(--separator)] bg-[var(--surface)] p-6 sm:p-7 space-y-5 shadow-xl max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--separator)]">
              <div>
                <div className="text-[13px] font-medium text-[var(--tint)]">
                  À propos de l’application
                </div>
                <h2
                  id="fluidlab-about-title"
                  className="text-[20px] font-bold text-[var(--label)] mt-0.5"
                >
                  FLUIDLAB — Suite d’ingénierie des fluides
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                aria-label="Fermer la fenêtre À propos"
                className="press min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--label-2)] hover:bg-[var(--surface-2)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-[15px] text-[var(--label-2)] leading-relaxed">
              <div>
                <h3 className="font-semibold text-[var(--label)] mb-1">
                  À quoi sert FLUIDLAB ?
                </h3>
                <p>
                  FLUIDLAB est un environnement gratuit et hors ligne de mécanique des fluides destiné aux étudiants, enseignants et ingénieurs hydrauliciens. Il permet d’analyser vos relevés, d’exécuter des calculs SI vérifiables et de dimensionner conduites, pompes et réseaux maillés.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[var(--label)] mb-1">
                  Fonctions principales
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-[14px]">
                  <li>
                    <strong className="text-[var(--label)]">Données réelles :</strong> import/export CSV &amp; XLSX, contrôle qualité et sauvegarde locale (IndexedDB).
                  </li>
                  <li>
                    <strong className="text-[var(--label)]">Moteur scientifique SI :</strong>{' '}
                    <MathText text={"15 calculateurs déterministes (Darcy–Weisbach, 2 branches parallèles, Venturi, ISO 5167, Pitot, Bernoulli, $\\mathrm{NPSH}_a$, Poiseuille/Stokes, Mach)."} />
                  </li>
                  <li>
                    <strong className="text-[var(--label)]">Pompes &amp; Hardy–Cross :</strong>{' '}
                    <MathText text={"courbes $H(Q)$, $P(Q)$, $\\eta(Q)$, $\\mathrm{NPSH}_r$, intersection réseau, affinité $N/D$ et export PDF hors ligne."} />
                  </li>
                  <li>
                    <strong className="text-[var(--label)]">Documentation &amp; Tutoriel :</strong> bibliothèque sourcée, recherche documentaire locale et guide de prise en main pas à pas.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-[14px] border border-[var(--separator)] bg-[var(--surface-2)] space-y-2.5">
                <div className="text-[15px] font-semibold text-[var(--label)]">
                  Contact &amp; Responsable du projet
                </div>
                <p className="text-[14px] text-[var(--label-2)]">
                  Projet développé par <strong className="text-[var(--label)]">Bienvenu Kalenga</strong>. Pour signaler une erreur de modèle ou proposer une amélioration :
                </p>
                <a
                  href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
                  className="press inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-[14px] font-semibold"
                >
                  <Mail className="w-4 h-4" />
                  <span>bienvenukalenga07@gmail.com</span>
                </a>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[var(--separator)]">
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="press min-h-[44px] px-5 text-[15px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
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
