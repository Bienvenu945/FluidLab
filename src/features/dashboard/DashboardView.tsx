import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Database,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Info,
  Search,
} from 'lucide-react';
import { BIBLIOGRAPHIC_REGISTRY, LIBRARY_ENTRIES } from '../../data/formulas/libraryData';
import { EXERCISES_BANK } from '../../data/exercises/exercisesData';
import { FLUID_PRESETS } from '../../physics/fluids/fluids';
import { CalculatorToolId } from '../../physics/types';
import { formatScientific } from '../../physics/units/units';
import { FluidLabState, getActiveProject } from '../../services/storage/localStore';
import { NavSectionId } from '../../components/layout/AppShell';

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
  equation: string;
  description: string;
}> = [
  {
    id: 'head_loss',
    title: 'Pertes de charge (Colebrook)',
    equation: 'h_f = f(L/D)(v²/2g)',
    description: 'Régime laminaire/turbulent, singularités ΣK et Δp.',
  },
  {
    id: 'parallel_pipes',
    title: 'Conduites en parallèle',
    equation: 'ΔH₁(Q₁) = ΔH₂(Q₂)',
    description: 'Répartition du débit entre 2 branches à nœuds communs.',
  },
  {
    id: 'npsha',
    title: 'NPSHa & Cavitation',
    equation: 'NPSHa = (p_atm - p_v)/ρg + z - h_f',
    description: 'Vérification de la marge de cavitation à l’aspiration.',
  },
  {
    id: 'pitot',
    title: 'Tube de Pitot / Prandtl',
    equation: 'v = Cp √(2Δp / ρ)',
    description: 'Mesure de vitesse locale (ISO 3966).',
  },
  {
    id: 'orifice',
    title: 'Diaphragme ISO 5167-2',
    equation: 'Q = Cd A₂ √(2Δp / ρ(1-β⁴))',
    description: 'Débitmètre à orifice et perte de pression permanente.',
  },
  {
    id: 'bernoulli',
    title: 'Théorème de Bernoulli',
    equation: 'p/ρg + v²/2g + z = H',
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
  const activeProject = getActiveProject(state);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    const formulas = LIBRARY_ENTRIES.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.chapterTitle.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
    );
    const exercises = EXERCISES_BANK.filter(
      (ex) =>
        ex.title.toLowerCase().includes(q) ||
        ex.chapterTitle.toLowerCase().includes(q) ||
        ex.statement.toLowerCase().includes(q)
    );
    const fluids = FLUID_PRESETS.filter((f) => f.name.toLowerCase().includes(q));

    return { formulas, exercises, fluids };
  }, [searchQuery]);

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

          <div className="w-full lg:w-96">
            <label htmlFor="global-search" className="sr-only">
              Rechercher un modèle, un fluide ou une fiche
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher : pompe, NPSH, Pitot, ISO 5167, eau..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>
        </div>

        {/* Live Search Results Panel */}
        {searchResults && (
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Résultats de recherche pour « {searchQuery} »
              </h2>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Effacer
              </button>
            </div>

            {searchResults.formulas.length === 0 &&
            searchResults.exercises.length === 0 &&
            searchResults.fluids.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Aucun contenu ne correspond à cette recherche.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {searchResults.formulas.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenLibraryEntry(item.id)}
                    className="text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-300 bg-slate-50 dark:bg-slate-950 cursor-pointer"
                  >
                    <div className="text-xs text-slate-500">Modèle · {item.chapterTitle}</div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{item.title}</div>
                  </button>
                ))}
                {searchResults.exercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onNavigate('exercises')}
                    className="text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-300 bg-slate-50 dark:bg-slate-950 cursor-pointer"
                  >
                    <div className="text-xs text-slate-500">Application · {ex.difficulty}</div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{ex.title}</div>
                  </button>
                ))}
                {searchResults.fluids.map((fl) => (
                  <button
                    key={fl.id}
                    type="button"
                    onClick={() => onOpenCalculatorTool('reynolds')}
                    className="text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-300 bg-slate-50 dark:bg-slate-950 cursor-pointer"
                  >
                    <div className="text-xs text-slate-500">Fluide · {fl.category}</div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{fl.name}</div>
                    <div className="mt-1 text-xs font-mono text-slate-600">
                      ρ = {formatScientific(fl.density, 1, state.settings.useFrenchComma)} kg/m³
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
                <div className="mt-1.5 text-xs font-mono text-sky-700 dark:text-sky-400">
                  {tool.equation}
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
    </div>
  );
}
