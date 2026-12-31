import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardList, HelpCircle, Wrench, XCircle } from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import {
  EXERCISES_BANK,
  ExerciseDifficulty,
  ExerciseItem,
} from '../../data/exercises/exercisesData';
import { formatScientific } from '../../physics/units/units';
import {
  ExerciseAttemptRecord,
  FluidLabSettings,
  TpReportRecord,
} from '../../services/storage/localStore';
import { MathFormula, MathText, stripMathDelimiters } from '../../components/scientific/MathFormula';
import type { LabExperimentId } from '../simulations/VirtualLabView';
import { GuidedTpScenariosPanel } from './GuidedTpScenariosPanel';
import { MachineDisassemblyQuizPanel } from './MachineDisassemblyQuizPanel';

export type ExercisesLearningTab = 'exercises' | 'tp_guided' | 'disassembly';

interface ExercisesViewProps {
  attempts: ExerciseAttemptRecord[];
  settings: FluidLabSettings;
  requestedTab?: ExercisesLearningTab | null;
  onClearRequestedTab?: () => void;
  onRecordAttempt: (attempt: ExerciseAttemptRecord) => void;
  onOpenHelp: () => void;
  onNavigate?: (section: NavSectionId) => void;
  onOpenLabExperiment?: (expId: LabExperimentId) => void;
  onOpenLibraryEntry?: (entryId: string) => void;
  onCreateTpFromScenario?: (draft: TpReportRecord) => void;
}

export function ExercisesView({
  attempts,
  settings,
  requestedTab = null,
  onClearRequestedTab,
  onRecordAttempt,
  onOpenHelp,
  onNavigate = () => undefined,
  onOpenLabExperiment = () => undefined,
  onOpenLibraryEntry = () => undefined,
  onCreateTpFromScenario = () => undefined,
}: ExercisesViewProps) {
  const [learningTab, setLearningTab] = useState<ExercisesLearningTab>(
    requestedTab ?? 'exercises'
  );
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | ExerciseDifficulty>('all');
  const [selectedId, setSelectedId] = useState(EXERCISES_BANK[0].id);

  useEffect(() => {
    if (requestedTab) {
      setLearningTab(requestedTab);
      onClearRequestedTab?.();
    }
  }, [requestedTab, onClearRequestedTab]);

  const [numericAnswer, setNumericAnswer] = useState('');
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [evaluation, setEvaluation] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);

  const filteredList = useMemo(() => {
    return EXERCISES_BANK.filter(
      (ex) => difficultyFilter === 'all' || ex.difficulty === difficultyFilter
    );
  }, [difficultyFilter]);

  const activeEx: ExerciseItem =
    filteredList.find((e) => e.id === selectedId) || filteredList[0] || EXERCISES_BANK[0];

  const handleSelectExercise = (id: string) => {
    setSelectedId(id);
    setNumericAnswer('');
    setSelectedMcq(null);
    setShowHint(false);
    setEvaluation(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeEx.type === 'qcm') {
      if (selectedMcq === null) {
        setEvaluation({
          isCorrect: false,
          message: 'Veuillez sélectionner une proposition avant de valider.',
        });
        return;
      }
      const isCorrect = selectedMcq === activeEx.correctOptionIndex;
      setEvaluation({
        isCorrect,
        message: isCorrect
          ? 'Réponse exacte ! Consultez la justification ci-dessous pour consolider la méthode.'
          : 'Ce n’est pas la bonne proposition. Analysez le corrigé détaillé ci-dessous.',
      });
      onRecordAttempt({
        id: `att_${Date.now()}`,
        exerciseId: activeEx.id,
        chapterId: activeEx.chapterId,
        exerciseTitle: activeEx.title,
        isCorrect,
        submittedAnswer: stripMathDelimiters(activeEx.options[selectedMcq]),
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const parsed = Number(numericAnswer.trim().replace(',', '.'));
    if (!numericAnswer.trim() || !Number.isFinite(parsed)) {
      setEvaluation({
        isCorrect: false,
        message: 'Veuillez saisir une valeur numérique valide (ex. 44,15).',
      });
      return;
    }

    const expected = activeEx.expectedValue;
    const relErrorPct =
      expected === 0
        ? Math.abs(parsed) * 100
        : (Math.abs(parsed - expected) / Math.abs(expected)) * 100;
    const isCorrect = relErrorPct <= activeEx.relativeTolerancePercent;

    const fmtExpected = formatScientific(expected, settings.decimals, settings.useFrenchComma);
    const fmtErr = formatScientific(relErrorPct, 2, settings.useFrenchComma);

    setEvaluation({
      isCorrect,
      message: isCorrect
        ? `Exact ! Écart relatif de ${fmtErr} % (tolérance admise : ±${activeEx.relativeTolerancePercent} %). Valeur de référence : ${fmtExpected} ${activeEx.unit}.`
        : `Résultat hors tolérance (écart de ${fmtErr} %, tolérance ±${activeEx.relativeTolerancePercent} %). Valeur attendue : ${fmtExpected} ${activeEx.unit}.`,
    });

    onRecordAttempt({
      id: `att_${Date.now()}`,
      exerciseId: activeEx.id,
      chapterId: activeEx.chapterId,
      exerciseTitle: activeEx.title,
      isCorrect,
      submittedAnswer: `${numericAnswer} ${activeEx.unit}`,
      timestamp: new Date().toISOString(),
    });
  };

  const solvedIds = useMemo(
    () => new Set(attempts.filter((a) => a.isCorrect).map((a) => a.exerciseId)),
    [attempts]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Espace d’apprentissage, TP guidés &amp; Démontage 3D
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            QCM et calculs vérifiés, scénarios de travaux pratiques pas à pas et quiz de reconnaissance des pièces 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            <button
              type="button"
              onClick={() => setLearningTab('exercises')}
              className={`press inline-flex items-center gap-1.5 min-h-[40px] px-3 text-[13px] font-medium rounded-lg cursor-pointer ${
                learningTab === 'exercises'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Exercices ({solvedIds.size}/{EXERCISES_BANK.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setLearningTab('tp_guided')}
              className={`press inline-flex items-center gap-1.5 min-h-[40px] px-3 text-[13px] font-medium rounded-lg cursor-pointer ${
                learningTab === 'tp_guided'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>TP Guidés (4)</span>
            </button>
            <button
              type="button"
              onClick={() => setLearningTab('disassembly')}
              className={`press inline-flex items-center gap-1.5 min-h-[40px] px-3 text-[13px] font-medium rounded-lg cursor-pointer ${
                learningTab === 'disassembly'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>Démontage 3D &amp; Quiz</span>
            </button>
          </div>
        </div>
      </div>

      {learningTab === 'tp_guided' && (
        <GuidedTpScenariosPanel
          settings={settings}
          onNavigate={onNavigate}
          onOpenLabExperiment={onOpenLabExperiment}
          onOpenLibraryEntry={onOpenLibraryEntry}
          onCreateTpReport={onCreateTpFromScenario}
        />
      )}

      {learningTab === 'disassembly' && (
        <MachineDisassemblyQuizPanel onRecordAttempt={onRecordAttempt} />
      )}

      {learningTab === 'exercises' && (
        <>
          {/* Difficulty Segmented Filter */}
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'Fondamental', 'Intermédiaire', 'Avancé'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficultyFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  difficultyFilter === lvl
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {lvl === 'all' ? 'Tous niveaux' : lvl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Exercise List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredList.map((ex) => {
            const isSelected = ex.id === activeEx.id;
            const isSolved = solvedIds.has(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelectExercise(ex.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-400 dark:border-sky-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>{ex.chapterTitle}</span>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span>{ex.difficulty}</span>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span>{ex.type === 'qcm' ? 'QCM' : 'Numérique'}</span>
                  </span>
                  {isSolved && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Validé</span>
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {ex.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Exercise Card */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span>{activeEx.chapterTitle}</span>
              <span className="text-slate-400 dark:text-slate-500">·</span>
              <span>Niveau {activeEx.difficulty}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {activeEx.title}
            </h2>
          </div>

          <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed">
            <MathText text={activeEx.statement} />
          </p>

          <div>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="press inline-flex items-center gap-1.5 min-h-[44px] text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? 'Masquer l’indice' : 'Afficher un indice méthodologique'}</span>
            </button>
            {showHint && (
              <div className="mt-2 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-2.5">
                <p className="leading-relaxed">
                  <MathText text={activeEx.hint} />
                </p>
                {activeEx.type === 'numeric' && activeEx.formulaHintLatex && (
                  <div className="pt-1 border-t border-slate-200/80 dark:border-slate-800">
                    <MathFormula latex={activeEx.formulaHintLatex} block align="left" copyable />
                  </div>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {activeEx.type === 'qcm' ? (
              <div className="space-y-2">
                {activeEx.options.map((opt, idx) => (
                  <label
                    key={idx}
                    className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                      selectedMcq === idx
                        ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950'
                    }`}
                  >
                    <input
                      type="radio"
                      name="mcq-option"
                      checked={selectedMcq === idx}
                      onChange={() => setSelectedMcq(idx)}
                      className="mt-1 accent-sky-600"
                    />
                    <span className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      <MathText text={opt} />
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <div>
                <label htmlFor="numeric-answer" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Votre réponse numérique (tolérance ±{activeEx.relativeTolerancePercent} %)
                </label>
                <div className="flex max-w-xs rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-950 focus-within:ring-2 focus-within:ring-sky-600">
                  <input
                    id="numeric-answer"
                    type="text"
                    inputMode="decimal"
                    value={numericAnswer}
                    onChange={(e) => setNumericAnswer(e.target.value)}
                    placeholder="Ex. 44,15"
                    className="flex-1 px-3 py-2 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-700">
                    {activeEx.unit}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
              >
                Vérifier ma réponse
              </button>
              <button
                type="button"
                onClick={onOpenHelp}
                className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#0066CC] dark:text-sky-400" />
                <span>Consulter le tutoriel</span>
              </button>
            </div>
          </form>

          {evaluation && (
            <div
              role="status"
              className={`p-4 rounded-lg border space-y-3 ${
                evaluation.isCorrect
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2 text-sm font-semibold">
                {evaluation.isCorrect ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                )}
                <span>{evaluation.message}</span>
              </div>

              <div className="pt-2 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-semibold mb-1.5">Correction détaillée</div>
                <ol className="text-xs sm:text-sm list-decimal pl-4 space-y-1.5 leading-relaxed">
                  {activeEx.correctionSteps.map((step, i) => (
                    <li key={i}>
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}
