import { Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import { MachinePart, MachinePartGroup } from '../../../../physics/types';
import {
  MACHINE_PART_GROUP_LABELS,
  MACHINE_PART_GROUP_ORDER,
} from '../../../../physics/machines/common';

interface MachinePartsTreeProps {
  parts: MachinePart[];
  selectedPartId: string | null;
  isolatedPartId: string | null;
  hiddenPartIds: ReadonlySet<string>;
  onSelectPart: (partId: string) => void;
  onToggleHide: (partId: string) => void;
  onResetVisibility: () => void;
  onClose: () => void;
}

export function MachinePartsTree({
  parts,
  selectedPartId,
  isolatedPartId,
  hiddenPartIds,
  onSelectPart,
  onToggleHide,
  onResetVisibility,
  onClose,
}: MachinePartsTreeProps) {
  const grouped = new Map<MachinePartGroup, MachinePart[]>();
  for (const g of MACHINE_PART_GROUP_ORDER) {
    grouped.set(g, []);
  }
  for (const part of parts) {
    const arr = grouped.get(part.group) ?? [];
    arr.push(part);
    grouped.set(part.group, arr);
  }

  const hasHiddenOrIsolated = hiddenPartIds.size > 0 || isolatedPartId !== null;

  return (
    <aside
      aria-label="Liste hiérarchique des pièces"
      className="bg-[var(--surface)] border border-[var(--separator)] rounded-xl shadow-lg overflow-hidden flex flex-col max-h-full"
    >
      <div className="px-3.5 py-2.5 border-b border-[var(--separator)] bg-[var(--surface-2)] flex items-center justify-between gap-2">
        <div>
          <h4 className="text-[13px] font-semibold text-[var(--label)]">
            Nomenclature ({parts.length} pièces)
          </h4>
          <p className="text-[11px] text-[var(--label-2)]">
            Touchez une pièce pour l’inspecter
          </p>
        </div>
        <div className="flex items-center gap-1">
          {hasHiddenOrIsolated && (
            <button
              type="button"
              onClick={onResetVisibility}
              title="Réafficher toutes les pièces"
              className="min-h-[34px] px-2 text-[11px] font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-[var(--tint)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Tout</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la liste des pièces"
            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-2.5 space-y-3 overflow-y-auto">
        {MACHINE_PART_GROUP_ORDER.map((groupKey) => {
          const items = grouped.get(groupKey) ?? [];
          if (items.length === 0) return null;
          return (
            <div key={groupKey} className="space-y-1">
              <div className="px-1.5 text-[11px] font-semibold text-[var(--label-2)]">
                {MACHINE_PART_GROUP_LABELS[groupKey]}
              </div>
              <div className="space-y-1">
                {items.map((part) => {
                  const isHidden = hiddenPartIds.has(part.id);
                  const isSelected = selectedPartId === part.id;
                  return (
                    <div
                      key={part.id}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[12px] transition-colors ${
                        isSelected
                          ? 'bg-sky-600/10 border-sky-500 text-[var(--label)]'
                          : 'bg-[var(--surface-2)] border-[var(--separator)] text-[var(--label)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectPart(part.id)}
                        className="flex-1 min-w-0 text-left py-1 font-medium truncate cursor-pointer"
                        title={part.labelFr}
                      >
                        {part.labelFr}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleHide(part.id)}
                        aria-label={isHidden ? `Afficher ${part.labelFr}` : `Masquer ${part.labelFr}`}
                        title={isHidden ? 'Afficher' : 'Masquer'}
                        className={`min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md cursor-pointer ${
                          isHidden
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-[var(--label-2)] hover:text-[var(--label)]'
                        }`}
                      >
                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
