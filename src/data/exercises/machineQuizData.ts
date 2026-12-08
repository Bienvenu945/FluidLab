import { MachineDefinition, MachinePart } from '../../physics/types';

export type PartQuizMode = 'identify_highlighted' | 'click_in_3d';

export interface MachinePartQuizQuestion {
  id: string;
  machineId: string;
  targetPart: MachinePart;
  mode: PartQuizMode;
  prompt: string;
  options: Array<{ partId: string; labelFr: string }>;
}

/**
 * Returns the machine parts sorted in deterministic step-by-step disassembly order
 * (`explodeOrder` ascending, tie-broken cleanly by part id).
 */
export function getDisassemblySequence(definition: MachineDefinition): MachinePart[] {
  return [...definition.parts].sort((a, b) => {
    if (a.explodeOrder !== b.explodeOrder) {
      return a.explodeOrder - b.explodeOrder;
    }
    return a.id.localeCompare(b.id);
  });
}

/**
 * Generates deterministic 3D parts recognition questions for any machine in the catalog.
 */
export function buildMachinePartQuizQuestions(
  definition: MachineDefinition
): MachinePartQuizQuestion[] {
  const parts = getDisassemblySequence(definition);
  if (parts.length === 0) return [];

  // Prioritize hotspot parts plus other distinct organs, up to 6 questions per machine
  const hotspotIds = definition.hotspots.map((h) => h.partId);
  const prioritized = [
    ...parts.filter((p) => hotspotIds.includes(p.id)),
    ...parts.filter((p) => !hotspotIds.includes(p.id)),
  ].slice(0, Math.min(6, parts.length));

  return prioritized.map((targetPart, idx) => {
    const mode: PartQuizMode =
      idx % 2 === 0 ? 'click_in_3d' : 'identify_highlighted';

    // Pick 3 deterministic distractors
    const others = parts.filter((p) => p.id !== targetPart.id);
    const distractors: MachinePart[] = [];
    for (let k = 0; k < others.length && distractors.length < 3; k++) {
      const candidate = others[(idx * 3 + k * 2) % others.length];
      if (!distractors.some((d) => d.id === candidate.id)) {
        distractors.push(candidate);
      }
    }

    const combined = [targetPart, ...distractors].sort((a, b) =>
      a.id.localeCompare(b.id)
    );

    return {
      id: `quiz_${definition.id}_${targetPart.id}`,
      machineId: definition.id,
      targetPart,
      mode,
      prompt:
        mode === 'click_in_3d'
          ? `Cliquez directement sur le modèle 3D pour sélectionner l’organe suivant : « ${targetPart.labelFr} » (${targetPart.role})`
          : `L’organe mis en surbrillance bleue sur la vue 3D assure la fonction : « ${targetPart.role} ». De quelle pièce s’agit-il ?`,
      options: combined.map((p) => ({
        partId: p.id,
        labelFr: p.labelFr,
      })),
    };
  });
}

export function evaluatePartQuizAnswer(
  question: MachinePartQuizQuestion,
  submittedPartId: string | null
): {
  isCorrect: boolean;
  feedback: string;
} {
  if (!submittedPartId) {
    return {
      isCorrect: false,
      feedback: 'Aucune pièce n’a été sélectionnée.',
    };
  }
  const isCorrect = submittedPartId === question.targetPart.id;
  if (isCorrect) {
    return {
      isCorrect: true,
      feedback: `Exact ! « ${question.targetPart.labelFr} » (${question.targetPart.meshName}) — Matériau typique : ${question.targetPart.material || 'acier / alliage industriel'}.`,
    };
  }
  return {
    isCorrect: false,
    feedback: `Ce n’est pas la bonne pièce. L’organe attendu était « ${question.targetPart.labelFr} » (${question.targetPart.meshName}).`,
  };
}
