import { Eye, EyeOff, Focus, Layers, X } from 'lucide-react';
import { MachinePart } from '../../../../physics/types';
import {
  MACHINE_PART_GROUP_LABELS,
  MACHINE_PHYSICS_FORMULAS,
} from '../../../../physics/machines/common';
import { MathFormula, MathText } from '../../MathFormula';

interface PartInfoPanelProps {
  part: MachinePart;
  isHidden: boolean;
  isIsolated: boolean;
  ghostMode: boolean;
  onToggleHide: (partId: string) => void;
  onToggleIsolate: (partId: string) => void;
  onToggleGhost: () => void;
  onClose: () => void;
}

export function PartInfoPanel({
  part,
  isHidden,
  isIsolated,
  ghostMode,
  onToggleHide,
  onToggleIsolate,
  onToggleGhost,
  onClose,
}: PartInfoPanelProps) {
  const formulas = (part.physicsLinks ?? [])
    .map((id) => MACHINE_PHYSICS_FORMULAS[id])
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  return (
    <aside
      aria-label={`Fiche pièce : ${part.labelFr}`}
      className="bg-[var(--surface)] border border-[var(--separator)] rounded-xl shadow-lg overflow-hidden flex flex-col max-h-full"
    >
      <div className="px-3.5 py-2.5 border-b border-[var(--separator)] bg-[var(--surface-2)] flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-[14px] font-semibold text-[var(--label)] leading-snug">
            {part.labelFr}
          </h4>
          <div className="text-[11px] text-[var(--label-2)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
            <span>{MACHINE_PART_GROUP_LABELS[part.group]}</span>
            {part.material && (
              <>
                <span aria-hidden="true">·</span>
                <span>{part.material}</span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche pièce"
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] hover:text-[var(--label)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-3 overflow-y-auto text-[13px]">
        {/* Visibility / Isolation / Ghost actions */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onToggleIsolate(part.id)}
            className={`min-h-[36px] px-2.5 text-[12px] font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
              isIsolated
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-[var(--surface-2)] text-[var(--label)] border-[var(--separator)]'
            }`}
          >
            <Focus className="w-3.5 h-3.5" />
            <span>{isIsolated ? 'Tout afficher' : 'Isoler'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGhost}
            className={`min-h-[36px] px-2.5 text-[12px] font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
              ghostMode
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-[var(--surface-2)] text-[var(--label)] border-[var(--separator)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Fantôme</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleHide(part.id)}
            className={`min-h-[36px] px-2.5 text-[12px] font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
              isHidden
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-[var(--surface-2)] text-[var(--label)] border-[var(--separator)]'
            }`}
          >
            {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{isHidden ? 'Afficher' : 'Masquer'}</span>
          </button>
        </div>

        <p className="text-[var(--label)] leading-relaxed">
          <MathText text={part.role} />
        </p>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-[var(--label-2)] border-t border-[var(--separator)] pt-2">
          <span>Nœud : {part.meshName}</span>
          <span>Ordre d’éclatement : #{part.explodeOrder}</span>
        </div>

        {formulas.length > 0 && (
          <div className="space-y-2 border-t border-[var(--separator)] pt-2.5">
            <div className="text-[12px] font-semibold text-[var(--label)]">
              Relations physiques liées
            </div>
            {formulas.map((spec) => (
              <div
                key={spec.id}
                className="p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--separator)] space-y-1"
              >
                <MathFormula
                  latex={spec.formulaLatex}
                  block
                  align="left"
                  caption={spec.titleFr}
                  copyable
                />
                <div className="text-[11px] text-[var(--label-2)]">
                  <MathText text={spec.variablesFr} /> | SI : {spec.unitSi}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
