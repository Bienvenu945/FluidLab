import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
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
  Network,
  Search,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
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
import { DashboardLiveSimSection } from './DashboardLiveSimSection';

const DashboardAboutModal = lazy(() =>
  import('./DashboardAboutModal').then((m) => ({ default: m.DashboardAboutModal }))
);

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
  const fmt = (v: number, d: number = state.settings.decimals) =>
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
        <DashboardLiveSimSection
          liveSim={liveSim}
          simFluidId={simFluidId}
          onChangeSimFluidId={setSimFluidId}
          simRoughnessId={simRoughnessId}
          onChangeSimRoughnessId={setSimRoughnessId}
          simDiameterMm={simDiameterMm}
          onChangeSimDiameterMm={setSimDiameterMm}
          simFlowLs={simFlowLs}
          onChangeSimFlowLs={setSimFlowLs}
          useFrenchComma={state.settings.useFrenchComma}
          prefersReducedMotion={prefersReducedMotion}
          fmt={fmt}
        />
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

      {showAbout && (
        <Suspense fallback={null}>
          <DashboardAboutModal onClose={() => setShowAbout(false)} />
        </Suspense>
      )}
    </div>
  );
}
