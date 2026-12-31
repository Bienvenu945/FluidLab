import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
} from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import { MathText } from '../../components/scientific/MathFormula';
import {
  buildTpReportFromScenario,
  GUIDED_TP_SCENARIOS,
  GuidedTpScenario,
} from '../../data/exercises/tpScenariosData';
import type { FluidLabSettings, TpReportRecord } from '../../services/storage/localStore';
import type { LabExperimentId } from '../simulations/VirtualLabView';

interface GuidedTpScenariosPanelProps {
  settings: FluidLabSettings;
  onNavigate: (section: NavSectionId) => void;
  onOpenLabExperiment: (expId: LabExperimentId) => void;
  onOpenLibraryEntry: (entryId: string) => void;
  onCreateTpReport: (draft: TpReportRecord) => void;
}

export function GuidedTpScenariosPanel({
  settings,
  onNavigate,
  onOpenLabExperiment,
  onOpenLibraryEntry,
  onCreateTpReport,
}: GuidedTpScenariosPanelProps) {
  const [selectedId, setSelectedId] = useState(GUIDED_TP_SCENARIOS[0].id);
  const [checkedByScenario, setCheckedByScenario] = useState<Record<string, string[]>>({});
  const [notesByScenario, setNotesByScenario] = useState<Record<string, string>>({});

  const active: GuidedTpScenario = useMemo(
    () => GUIDED_TP_SCENARIOS.find((s) => s.id === selectedId) ?? GUIDED_TP_SCENARIOS[0],
    [selectedId]
  );

  const completedStages = checkedByScenario[active.id] ?? [];
  const studentNote = notesByScenario[active.id] ?? '';

  const toggleStage = (stageId: string) => {
    setCheckedByScenario((prev) => {
      const cur = prev[active.id] ?? [];
      const next = cur.includes(stageId)
        ? cur.filter((id) => id !== stageId)
        : [...cur, stageId];
      return { ...prev, [active.id]: next };
    });
  };

  const handleLaunchModule = () => {
    if (active.targetSection === 'lab' && active.labExperimentId) {
      onOpenLabExperiment(active.labExperimentId);
    } else {
      onNavigate(active.targetSection);
    }
  };

  const handleGenerateReport = () => {
    const draft = buildTpReportFromScenario(active.id, settings);
    if (studentNote.trim()) {
      draft.comments = `${studentNote.trim()}\n\n${draft.comments}`;
    }
    onCreateTpReport(draft);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Scenarios Master List */}
      <aside className="lg:col-span-4 space-y-2.5" aria-label="Liste des scénarios de TP guidés">
        {GUIDED_TP_SCENARIOS.map((sc) => {
          const isSelected = sc.id === active.id;
          const doneCount = (checkedByScenario[sc.id] ?? []).length;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSelectedId(sc.id)}
              className={`press w-full text-left p-4 rounded-[14px] border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--surface-2)] border-[var(--tint)]'
                  : 'bg-[var(--surface)] border-[var(--separator)] hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[12px] font-mono tabular-nums text-[var(--label-2)]">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-semibold text-[var(--tint)]">{sc.code}</span>
                  <span>{sc.domain}</span>
                </span>
                <span className={doneCount === 4 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                  {doneCount}/4 étapes
                </span>
              </div>
              <div
                className={`mt-1 text-[15px] font-semibold leading-snug ${
                  isSelected ? 'text-[var(--tint)]' : 'text-[var(--label)]'
                }`}
              >
                {sc.title}
              </div>
              <div className="mt-1 text-[12px] text-[var(--label-2)]">
                Durée indicative : {sc.durationMin} min
              </div>
            </button>
          );
        })}
      </aside>

      {/* Active Guided TP Detail */}
      <article className="lg:col-span-8 bg-[var(--surface)] border border-[var(--separator)] rounded-[16px] p-5 sm:p-7 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[var(--separator)]">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-mono font-semibold text-[var(--tint)]">
              <span>{active.code}</span>
              <span className="text-[var(--label-2)] font-normal">{active.domain}</span>
              <span className="text-[var(--label-2)] font-normal">{completedStages.length}/4 étapes validées</span>
            </div>
            <h2 className="text-[20px] sm:text-[23px] font-bold tracking-tight text-[var(--label)] mt-1">
              {active.title}
            </h2>
            <p className="text-[14px] text-[var(--label-2)] mt-1.5 leading-relaxed">
              <MathText text={active.summary} />
            </p>
          </div>
        </header>

        {/* Quick Links to Library Sheet + Interactive Module */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onOpenLibraryEntry(active.libraryEntryId)}
            className="press inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[14px] font-medium text-[var(--label)] cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[var(--tint)]" />
            <span>Fiche théorique : {active.libraryEntryTitle}</span>
          </button>

          <button
            type="button"
            onClick={handleLaunchModule}
            className="press inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-[14px] font-semibold cursor-pointer"
          >
            <span>{active.targetModuleLabel}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Structured Stages: Observer -> Manipuler -> Mesurer -> Conclure */}
        <section className="space-y-3">
          <h3 className="text-[13px] font-semibold text-[var(--label-2)] uppercase tracking-wide">
            Protocole guidé (Observer → Manipuler → Mesurer → Conclure)
          </h3>

          <div className="divide-y divide-[var(--separator)] rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] overflow-hidden">
            {active.stages.map((stage) => {
              const checked = completedStages.includes(stage.id);
              return (
                <div key={stage.id} className="p-4 flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleStage(stage.id)}
                    aria-pressed={checked}
                    aria-label={`Valider l’étape ${stage.labelFr}`}
                    className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-[var(--separator)] bg-[var(--surface-2)] text-transparent hover:border-[var(--tint)]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[14px] font-semibold text-[var(--label)]">
                      {stage.labelFr}
                    </div>
                    <p className="text-[14px] text-[var(--label)] leading-relaxed">
                      <MathText text={stage.instruction} />
                    </p>
                    <div className="text-[12px] text-[var(--label-2)] flex items-start gap-1.5 pt-0.5">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[var(--tint)] shrink-0 mt-0.5" />
                      <span>
                        <strong>Point de contrôle :</strong>{' '}
                        <MathText text={stage.checkpointPrompt} />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Student Synthesis Notes + Expected Physical Takeaway */}
        <section className="space-y-3">
          <div className="p-4 rounded-[14px] border border-[var(--separator)] bg-[var(--surface-2)] space-y-1">
            <div className="text-[12px] font-semibold text-[var(--tint)]">
              Synthèse physique attendue
            </div>
            <p className="text-[13px] text-[var(--label)] leading-relaxed">
              <MathText text={active.expectedTakeaway} />
            </p>
          </div>

          <div>
            <label
              htmlFor="tp-student-notes"
              className="block text-[13px] font-medium text-[var(--label-2)] mb-1.5"
            >
              Observations personnelles à injecter dans le rapport PDF
            </label>
            <textarea
              id="tp-student-notes"
              rows={3}
              value={studentNote}
              onChange={(e) =>
                setNotesByScenario((prev) => ({ ...prev, [active.id]: e.target.value }))
              }
              placeholder="Notez ici vos relevés clés, écarts observés et conclusions d’ingénierie..."
              className="w-full p-3 text-[14px] rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] focus:outline-none focus:border-[var(--tint)]"
            />
          </div>
        </section>

        <footer className="pt-4 border-t border-[var(--separator)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] text-[var(--label-2)]">
            Pré-remplit le compte rendu avec protocole, données de référence, captures 3D et nomenclature BOM.
          </span>
          <button
            type="button"
            onClick={handleGenerateReport}
            className="press inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-[14px] font-semibold cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Générer le rapport TP &amp; PDF</span>
          </button>
        </footer>
      </article>
    </div>
  );
}
