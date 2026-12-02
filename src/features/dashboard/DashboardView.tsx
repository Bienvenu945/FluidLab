import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Info,
  Mail,
  Search,
  X,
} from 'lucide-react';
import { BIBLIOGRAPHIC_REGISTRY } from '../../data/formulas/libraryData';
import { EXERCISES_BANK } from '../../data/exercises/exercisesData';
import { CalculatorToolId } from '../../physics/types';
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
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAbout, setShowAbout] = useState(false);
  const activeProject = getActiveProject(state);

  useEffect(() => {
    if (!showAbout) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAbout(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout]);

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
      {/* Engineering Workbench Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Poste d’ingénierie et de recherche · Projet actif : {activeProject.name}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              FLUIDLAB — Suite de mécanique des fluides
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Importez vos relevés CSV/XLSX, analysez les courbes et points de fonctionnement de pompes, exécutez des calculs SI vérifiables et produisez des rapports techniques sourcés.
            </p>
          </div>

          <div className="w-full lg:w-96 space-y-2.5">
            <div className="flex lg:justify-end">
              <button
                type="button"
                onClick={() => setShowAbout(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-sky-600" />
                <span>À propos de FLUIDLAB & Contact</span>
              </button>
            </div>
            <label htmlFor="global-search" className="sr-only">
              Rechercher dans la base RAG locale et le projet actif
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Recherche RAG locale : cavitation, Moody, ISO 5167, eau..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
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
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Effacer
              </button>
            </div>

            {searchResults.ragHits.length === 0 && searchResults.exercises.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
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
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="truncate">{hit.subtitle}</span>
                        <span className="font-mono px-1.5 py-0.5 rounded bg-sky-100/70 dark:bg-sky-950 text-sky-700 dark:text-sky-300 shrink-0">
                          {hit.score} %
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {hit.title}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {hit.excerpt}
                      </p>
                      {hit.formulaLatex && (
                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto text-xs">
                          <MathFormula latex={hit.formulaLatex} />
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {hit.citations[0] || hit.provenanceLabel}
                    </div>
                  </button>
                ))}
                {searchResults.exercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onNavigate('exercises')}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="text-[11px] text-slate-500">Application · {ex.difficulty}</div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {ex.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {ex.statement}
                      </p>
                    </div>
                    <div className="text-[11px] text-sky-700 dark:text-sky-400 font-medium">
                      Ouvrir dans Exercices →
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Active Project Quantitative Summary (strictly derived from real local project state) */}
      <section aria-label="État réel du projet actif">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Jeux de données (CSV/XLSX)
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {activeProject.datasets.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('datasets')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Importer / tracer
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Études de pompes hydrauliques
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {activeProject.pumpStudies.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('pumps')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Analyser pompes
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Calculs SI tracés
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {activeProject.calculations.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Gérer projets
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Rapports & Sources vérifiées
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {state.tpReports.length} / {BIBLIOGRAPHIC_REGISTRY.length + state.customSources.length}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('tp')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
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
            title: 'Machines hydrauliques & Pompes',
            desc: 'Courbes H(Q), P(Q), η(Q), NPSHr, intersection réseau, affinité N/D, série/parallèle.',
            icon: Gauge,
            action: () => onNavigate('pumps'),
            cta: 'Ouvrir le module Pompes',
          },
          {
            title: 'Rapports techniques complets',
            desc: 'Synthèse méthodologique, tableaux, courbes SVG, export PDF / XLSX / CSV / JSON.',
            icon: FileSpreadsheet,
            action: () => onNavigate('tp'),
            cta: 'Créer un rapport',
          },
          {
            title: 'Base documentaire sourcée',
            desc: 'Ouvrages, normes ISO 9906 / 5167 / 3966 et traçabilité stricte de provenance.',
            icon: BookOpen,
            action: () => onNavigate('library'),
            cta: 'Consulter les sources',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <Icon className="w-5 h-5 text-sky-600 mb-2.5" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{card.title}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
              </div>
              <button
                type="button"
                onClick={card.action}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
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
                Outils de calcul scientifique (12 modèles SI)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Moteur déterministe indépendant de l’IA avec affichage des formules et substitutions numériques
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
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
                className="text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 bg-slate-50/70 dark:bg-slate-950/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {tool.title}
                  </span>
                  <Calculator className="w-4 h-4 text-sky-600 shrink-0" />
                </div>
                <div className="mt-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto text-xs">
                  <MathFormula latex={tool.equationLatex} />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
              <Info className="w-4 h-4 text-sky-600" />
              <span>Périmètre technique et limites assumées</span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
              <p>
                <strong>Opérationnel :</strong> Hydrostatique, cinématique, Bernoulli généralisé, Reynolds, Darcy-Weisbach / Colebrook-White, 2 branches parallèles, Venturi, diaphragme (ISO 5167-2), Pitot (ISO 3966), pompes centrifuges H/P/η/NPSH, import/export CSV/XLSX/JSON.
              </p>
              <p>
                <strong>Non implémenté à ce stade :</strong> Solveur CFD 2D/3D Navier-Stokes, réseaux maillés multi-boucles (Hardy-Cross généralisé), coup de bélier transitoire complet et écoulements compressibles supersoniques.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onOpenLabExperiment('pipe_flow')}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 text-xs font-medium cursor-pointer"
            >
              <span>Ouvrir le banc d’essai 1D (Profils & Moody)</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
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
                <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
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
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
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
                    <strong>Pompes & courbes ECharts :</strong> courbes H(Q), P(Q), η(Q), NPSHr, intersection réseau, associations série/parallèle, affinité N/D et export PDF hors ligne.
                  </li>
                  <li>
                    <strong>Recherche documentaire & IA :</strong> bibliothèque sourcée, recherche RAG locale (0 quota) et assistant Gemini Free optionnel.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Contact & Responsable du projet
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Projet développé par <strong>Bienvenu Kalenga</strong>. Pour signaler une erreur de modèle, proposer une amélioration ou poser une question :
                </p>
                <a
                  href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium transition-colors"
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
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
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
