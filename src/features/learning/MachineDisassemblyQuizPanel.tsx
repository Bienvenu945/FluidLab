import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  RotateCcw,
  Wrench,
  XCircle,
} from 'lucide-react';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { LazyUniversalMachine3DViewer } from '../../components/scientific/three/LazyThreeViewers';
import {
  buildMachinePartQuizQuestions,
  evaluatePartQuizAnswer,
  getDisassemblySequence,
} from '../../data/exercises/machineQuizData';
import { MACHINE_CATALOG } from '../../data/machines/catalog';
import {
  MACHINE_PART_GROUP_LABELS,
  MACHINE_PHYSICS_FORMULAS,
} from '../../physics/machines/common';
import type { ExerciseAttemptRecord } from '../../services/storage/localStore';

interface MachineDisassemblyQuizPanelProps {
  onRecordAttempt: (attempt: ExerciseAttemptRecord) => void;
}

export function MachineDisassemblyQuizPanel({
  onRecordAttempt,
}: MachineDisassemblyQuizPanelProps) {
  const [machineId, setMachineId] = useState<string>(MACHINE_CATALOG[0].id);
  const [subMode, setSubMode] = useState<'disassembly' | 'quiz'>('disassembly');

  // Disassembly step index: 0 = completely assembled, 1..N = N parts removed sequentially
  const [removedCount, setRemovedCount] = useState<number>(0);

  // Quiz state
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [selectedOptionPartId, setSelectedOptionPartId] = useState<string | null>(null);
  const [clicked3dPartId, setClicked3dPartId] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);

  const definition = useMemo(
    () => MACHINE_CATALOG.find((m) => m.id === machineId) ?? MACHINE_CATALOG[0],
    [machineId]
  );

  const orderedParts = useMemo(() => getDisassemblySequence(definition), [definition]);
  const quizQuestions = useMemo(() => buildMachinePartQuizQuestions(definition), [definition]);

  const activeQuestion = quizQuestions[questionIndex] ?? quizQuestions[0];

  const handleSelectMachine = (nextId: string) => {
    setMachineId(nextId);
    setRemovedCount(0);
    setQuestionIndex(0);
    setSelectedOptionPartId(null);
    setClicked3dPartId(null);
    setQuizFeedback(null);
  };

  // Controlled 3D viewer props for Disassembly vs Quiz mode
  const currentStepPart =
    removedCount > 0 ? orderedParts[removedCount - 1] ?? null : null;
  const nextStepPart =
    removedCount < orderedParts.length ? orderedParts[removedCount] ?? null : null;

  const disassemblyHiddenIds = useMemo(() => {
    if (subMode !== 'disassembly' || removedCount <= 1) return new Set<string>();
    // Parts already removed earlier are hidden; the most recently extracted part remains visible in highlight!
    return new Set(orderedParts.slice(0, removedCount - 1).map((p) => p.id));
  }, [subMode, removedCount, orderedParts]);

  const controlledExplodeFactor =
    subMode === 'disassembly'
      ? Math.min(1, removedCount / Math.max(1, orderedParts.length))
      : 0.55;

  const controlledSelectedPartId =
    subMode === 'disassembly'
      ? currentStepPart?.id ?? null
      : activeQuestion?.mode === 'identify_highlighted'
        ? activeQuestion.targetPart.id
        : clicked3dPartId;

  const activePartFormulas = useMemo(() => {
    if (!currentStepPart?.physicsLinks) return [];
    return currentStepPart.physicsLinks
      .map((id) => MACHINE_PHYSICS_FORMULAS[id])
      .filter((f): f is NonNullable<typeof f> => Boolean(f));
  }, [currentStepPart]);

  const handleValidateQuiz = () => {
    if (!activeQuestion) return;
    const submitted =
      activeQuestion.mode === 'click_in_3d' ? clicked3dPartId : selectedOptionPartId;
    const res = evaluatePartQuizAnswer(activeQuestion, submitted);
    setQuizFeedback({ isCorrect: res.isCorrect, message: res.feedback });

    const submittedPart = definition.parts.find((p) => p.id === submitted);
    onRecordAttempt({
      id: `att_part_${Date.now()}`,
      exerciseId: activeQuestion.id,
      chapterId: 'machine_parts_3d',
      exerciseTitle: `[3D] ${definition.labelFr} — ${activeQuestion.targetPart.labelFr}`,
      isCorrect: res.isCorrect,
      submittedAnswer: submittedPart?.labelFr ?? submitted ?? 'Aucune sélection',
      timestamp: new Date().toISOString(),
    });
  };

  const handleNextQuestion = () => {
    setQuestionIndex((i) => (i + 1) % Math.max(1, quizQuestions.length));
    setSelectedOptionPartId(null);
    setClicked3dPartId(null);
    setQuizFeedback(null);
  };

  return (
    <div className="space-y-5">
      {/* Machine Selector & Mode Toggle */}
      <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <label
            htmlFor="disassembly-machine-select"
            className="text-[13px] font-semibold text-[var(--label)] shrink-0"
          >
            Machine étudiée :
          </label>
          <select
            id="disassembly-machine-select"
            value={machineId}
            onChange={(e) => handleSelectMachine(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[14px] font-medium text-[var(--label)] focus:outline-none focus:border-[var(--tint)]"
          >
            {MACHINE_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.labelFr} ({m.parts.length} pièces)
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] shrink-0">
          <button
            type="button"
            onClick={() => setSubMode('disassembly')}
            className={`press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-[13px] font-medium rounded-lg cursor-pointer ${
              subMode === 'disassembly'
                ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                : 'text-[var(--label-2)]'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Démontage pas à pas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubMode('quiz');
              setQuizFeedback(null);
            }}
            className={`press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-[13px] font-medium rounded-lg cursor-pointer ${
              subMode === 'quiz'
                ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                : 'text-[var(--label-2)]'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Quiz reconnaissance 3D</span>
          </button>
        </div>
      </div>

      {/* Main Split: 3D Viewport + Pedagogical Side Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <LazyUniversalMachine3DViewer
            machineId={definition.id}
            animated={false}
            height={440}
            controlledExplodeFactor={controlledExplodeFactor}
            controlledExplodeMode="sequential"
            controlledHiddenPartIds={disassemblyHiddenIds}
            controlledSelectedPartId={controlledSelectedPartId}
            hidePartsTreeAndSelectionCard={subMode === 'quiz'}
            onPartSelect={(partId) => {
              if (subMode === 'quiz' && activeQuestion?.mode === 'click_in_3d') {
                setClicked3dPartId(partId);
                setQuizFeedback(null);
              }
            }}
            telemetrySummary={
              subMode === 'disassembly'
                ? `Démontage : ${removedCount} / ${orderedParts.length} pièces déposées`
                : `Question ${questionIndex + 1} / ${quizQuestions.length} — Cliquez ou sélectionnez la pièce`
            }
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          {subMode === 'disassembly' ? (
            <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[12px] font-mono tabular-nums font-semibold text-[var(--tint)]">
                  ÉTAPE {removedCount} / {orderedParts.length}
                </div>
                <button
                  type="button"
                  onClick={() => setRemovedCount(0)}
                  disabled={removedCount === 0}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--label-2)] hover:text-[var(--tint)] disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tout réassembler</span>
                </button>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 rounded-full bg-[var(--surface-2)] overflow-hidden border border-[var(--separator)]">
                <div
                  className="h-full bg-[var(--tint)] transition-all duration-300"
                  style={{
                    width: `${(removedCount / Math.max(1, orderedParts.length)) * 100}%`,
                  }}
                />
              </div>

              {currentStepPart ? (
                <div className="space-y-3 pt-1">
                  <div className="p-3.5 rounded-xl border border-[var(--tint)]/40 bg-[var(--surface-2)] space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--label-2)]">
                      <span>{currentStepPart.meshName}</span>
                      <span>
                        {MACHINE_PART_GROUP_LABELS[currentStepPart.group]}
                      </span>
                    </div>
                    <h3 className="text-[17px] font-bold text-[var(--label)]">
                      {currentStepPart.labelFr}
                    </h3>
                    <p className="text-[13px] text-[var(--label)] leading-relaxed">
                      <MathText text={currentStepPart.role} />
                    </p>
                    {currentStepPart.material && (
                      <div className="text-[12px] text-[var(--label-2)]">
                        <strong>Matériau :</strong> {currentStepPart.material}
                      </div>
                    )}
                  </div>

                  {activePartFormulas.length > 0 && (
                    <div className="space-y-2">
                      {activePartFormulas.map((f) => (
                        <div
                          key={f.id}
                          className="p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]"
                        >
                          <MathFormula
                            latex={f.formulaLatex}
                            block
                            align="left"
                            caption={f.titleFr}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[14px] text-[var(--label-2)] space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-[var(--label)]">
                    <Layers className="w-4 h-4 text-[var(--tint)]" />
                    <span>Machine entièrement assemblée</span>
                  </div>
                  <p>
                    Appuyez sur « Déposer la pièce suivante » pour retirer les organes un par un dans l’ordre d’atelier ({orderedParts.length} étapes) avec l’explication mécanique associée.
                  </p>
                </div>
              )}

              {nextStepPart && (
                <div className="text-[12px] text-[var(--label-2)]">
                  Prochaine pièce à déposer :{' '}
                  <strong className="text-[var(--label)]">{nextStepPart.labelFr}</strong>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-[var(--separator)]">
                <button
                  type="button"
                  onClick={() => setRemovedCount((c) => Math.max(0, c - 1))}
                  disabled={removedCount === 0}
                  className="press flex-1 min-h-[44px] px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[13px] font-medium text-[var(--label)] disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Remonter</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRemovedCount((c) => Math.min(orderedParts.length, c + 1))
                  }
                  disabled={removedCount >= orderedParts.length}
                  className="press flex-1 min-h-[44px] px-3 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-[13px] font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Déposer la pièce suivante</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : activeQuestion ? (
            <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-4">
              <div className="flex items-center justify-between text-[12px] font-mono tabular-nums text-[var(--tint)]">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>QUIZ 3D</span>
                  <span className="text-[var(--label-2)]">·</span>
                  <span>QUESTION {questionIndex + 1} / {quizQuestions.length}</span>
                </span>
                <span>
                  {activeQuestion.mode === 'click_in_3d'
                    ? 'Pointage direct 3D'
                    : 'Choix multiple'}
                </span>
              </div>

              <p className="text-[15px] font-medium text-[var(--label)] leading-relaxed">
                <MathText text={activeQuestion.prompt} />
              </p>

              {activeQuestion.mode === 'click_in_3d' ? (
                <div className="p-3.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[13px] space-y-1">
                  <div className="text-[var(--label-2)]">
                    Pièce actuellement pointée dans la vue 3D :
                  </div>
                  <div className="font-mono font-semibold text-[var(--label)]">
                    {clicked3dPartId
                      ? definition.parts.find((p) => p.id === clicked3dPartId)?.meshName ??
                        clicked3dPartId
                      : 'Cliquez sur une pièce dans le visualiseur 3D à gauche'}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {activeQuestion.options.map((opt) => {
                    const checked = selectedOptionPartId === opt.partId;
                    return (
                      <button
                        key={opt.partId}
                        type="button"
                        onClick={() => {
                          setSelectedOptionPartId(opt.partId);
                          setQuizFeedback(null);
                        }}
                        className={`press w-full text-left p-3 rounded-xl border text-[13px] font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'border-[var(--tint)] bg-[var(--surface-2)] text-[var(--tint)]'
                            : 'border-[var(--separator)] bg-[var(--surface)] text-[var(--label)]'
                        }`}
                      >
                        <MathText text={opt.labelFr} />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleValidateQuiz}
                  className="press flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-[13px] font-semibold cursor-pointer"
                >
                  Valider
                </button>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="press min-h-[44px] px-4 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[13px] font-medium text-[var(--label)] cursor-pointer"
                >
                  Question suivante
                </button>
              </div>

              {quizFeedback && (
                <div
                  role="status"
                  className={`p-3.5 rounded-xl border text-[13px] flex items-start gap-2 ${
                    quizFeedback.isCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  {quizFeedback.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  )}
                  <span>
                    <MathText text={quizFeedback.message} />
                  </span>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
