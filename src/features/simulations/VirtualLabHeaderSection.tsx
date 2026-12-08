import { BookmarkPlus, FileSpreadsheet, HelpCircle, Info, RotateCcw } from 'lucide-react';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import {
  LabExperimentId,
  LabExperimentMeta,
  LabThemeFilter,
} from './virtualLabData';

interface VirtualLabHeaderSectionProps {
  activeExperiment: LabExperimentId;
  activeMeta: LabExperimentMeta;
  themeFilter: LabThemeFilter;
  visibleExperiments: LabExperimentMeta[];
  onSelectThemeFilter: (theme: LabThemeFilter) => void;
  onSelectExperiment: (id: LabExperimentId) => void;
  onResetExp: () => void;
  onSeedTpReport: () => void;
  onSaveSnapshot: () => void;
  onOpenHelp: () => void;
  onResetOpenFaq: () => void;
}

export function VirtualLabHeaderSection({
  activeExperiment,
  activeMeta,
  themeFilter,
  visibleExperiments,
  onSelectThemeFilter,
  onSelectExperiment,
  onResetExp,
  onSeedTpReport,
  onSaveSnapshot,
  onOpenHelp,
  onResetOpenFaq,
}: VirtualLabHeaderSectionProps) {
  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Banc d’essai paramétrique (Modèles 1D)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Explorez visuellement les phénomènes d’écoulement, ajustez les grandeurs physiques et observez en direct la réponse du moteur déterministe SI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetExp}
              className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
            <button
              type="button"
              onClick={onSeedTpReport}
              className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
              <span>Ouvrir en TP</span>
            </button>
            <button
              type="button"
              onClick={onSaveSnapshot}
              className="press inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Enregistrer le relevé</span>
            </button>
            <button
              type="button"
              onClick={onOpenHelp}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
              <span>Tutoriel banc 1D</span>
            </button>
          </div>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs border-y border-slate-200 dark:border-slate-800 py-3.5">
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">01. Montage</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Choisir un dispositif</span>
          </li>
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">02. Paramètres</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Fluide, géométrie, débit</span>
          </li>
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">03. Observation</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Lignes, profils et courbes</span>
          </li>
          <li className="text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-[#0066CC] dark:text-sky-400">04. Synthèse</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>Relevé, TP et FAQ</span>
          </li>
        </ol>
      </div>

      <section aria-label="Sélection du montage expérimental" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Filtrer par domaine physique
          </div>
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'all', label: 'Tous les montages' },
                { id: 'conduit_energy', label: 'Écoulements & Pertes' },
                { id: 'measurement_pressure', label: 'Mesure & Pression' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectThemeFilter(f.id)}
                aria-pressed={themeFilter === f.id}
                className={`press min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  themeFilter === f.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 md:grid-cols-2 ${
            visibleExperiments.length >= 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-2'
          } gap-4`}
        >
          {visibleExperiments.map((exp) => {
            const isSelected = activeExperiment === exp.id;
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => {
                  onSelectExperiment(exp.id);
                  onResetOpenFaq();
                }}
                aria-current={isSelected ? 'true' : undefined}
                className={`press text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 border-[#0066CC] dark:border-sky-400 shadow-xs'
                    : 'bg-white/75 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {exp.label}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <MathText text={exp.shortNote} />
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex items-start gap-3 px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <Info className="w-4 h-4 text-[#0066CC] dark:text-sky-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <div>
              <strong>Nature du modèle :</strong> Modèles analytiques 1D stationnaires (Bernoulli, Darcy–Weisbach) et corrélations empiriques validées (Colebrook–White, ISO 5167).
            </div>
            <div className="text-slate-600 dark:text-slate-400">
              <strong>Périmètre :</strong> Les schémas visualisent la géométrie et les profils théoriques exacts (parabolique de Poiseuille en laminaire, profil 1/7 en turbulent), sans solveur CFD maillé 2D/3D ni onde transitoire supersonique.
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-center">
          <MathFormula
            latex={activeMeta.equationLatex}
            block
            caption="Équation analytique active"
            copyable
          />
        </div>
      </div>
    </>
  );
}
