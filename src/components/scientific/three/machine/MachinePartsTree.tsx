import { useMemo, useRef, useState } from 'react';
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
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const { grouped, flatOrdered } = useMemo(() => {
    const map = new Map<MachinePartGroup, MachinePart[]>();
    for (const g of MACHINE_PART_GROUP_ORDER) {
      map.set(g, []);
    }
    for (const part of parts) {
      const arr = map.get(part.group) ?? [];
      arr.push(part);
      map.set(part.group, arr);
    }
    const flat: MachinePart[] = [];
    for (const g of MACHINE_PART_GROUP_ORDER) {
      const items = map.get(g) ?? [];
      for (const item of items) flat.push(item);
    }
    return { grouped: map, flatOrdered: flat };
  }, [parts]);

  const indexById = useMemo(() => {
    const idxMap = new Map<string, number>();
    flatOrdered.forEach((p, idx) => idxMap.set(p.id, idx));
    return idxMap;
  }, [flatOrdered]);

  const hasHiddenOrIsolated = hiddenPartIds.size > 0 || isolatedPartId !== null;
  const activeDescendantId = flatOrdered[focusedIndex]?.id
    ? `part-option-${flatOrdered[focusedIndex].id}`
    : undefined;

  const focusItemAt = (nextIdx: number) => {
    if (flatOrdered.length === 0) return;
    const bounded = (nextIdx + flatOrdered.length) % flatOrdered.length;
    setFocusedIndex(bounded);
    buttonRefs.current[bounded]?.focus();
  };

  const handleListKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusItemAt(currentIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusItemAt(currentIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusItemAt(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusItemAt(flatOrdered.length - 1);
    }
  };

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
            Flèches ↑/↓ puis Entrée pour inspecter
          </p>
        </div>
        <div className="flex items-center gap-1">
          {hasHiddenOrIsolated && (
            <button
              type="button"
              onClick={onResetVisibility}
              title="Réafficher toutes les pièces"
              className="min-h-[34px] px-2 text-[11px] font-medium rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-[var(--tint)] inline-flex items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Tout</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la liste des pièces"
            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-[var(--label-2)] cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        role="listbox"
        aria-label="Pièces de la machine"
        aria-activedescendant={activeDescendantId}
        className="p-2.5 space-y-3 overflow-y-auto"
      >
        {MACHINE_PART_GROUP_ORDER.map((groupKey) => {
          const items = grouped.get(groupKey) ?? [];
          if (items.length === 0) return null;
          return (
            <div key={groupKey} role="group" aria-label={MACHINE_PART_GROUP_LABELS[groupKey]} className="space-y-1">
              <div className="px-1.5 text-[11px] font-semibold text-[var(--label-2)]">
                {MACHINE_PART_GROUP_LABELS[groupKey]}
              </div>
              <div className="space-y-1">
                {items.map((part) => {
                  const isHidden = hiddenPartIds.has(part.id);
                  const isSelected = selectedPartId === part.id;
                  const flatIdx = indexById.get(part.id) ?? 0;
                  return (
                    <div
                      key={part.id}
                      id={`part-option-${part.id}`}
                      role="option"
                      aria-selected={isSelected}
                      aria-label={`${part.labelFr} — ${MACHINE_PART_GROUP_LABELS[part.group]}${isHidden ? ' (masquée)' : ''}`}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[12px] transition-colors ${
                        isSelected
                          ? 'bg-sky-600/12 border-sky-600 text-[var(--label)]'
                          : 'bg-[var(--surface-2)] border-[var(--separator)] text-[var(--label)]'
                      }`}
                    >
                      <button
                        ref={(el) => {
                          buttonRefs.current[flatIdx] = el;
                        }}
                        type="button"
                        onFocus={() => setFocusedIndex(flatIdx)}
                        onKeyDown={(e) => handleListKeyDown(e, flatIdx)}
                        onClick={() => onSelectPart(part.id)}
                        aria-describedby={`part-desc-${part.id}`}
                        className="flex-1 min-w-0 text-left py-1 font-medium truncate cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-sky-600"
                        title={part.role || part.labelFr}
                      >
                        {part.labelFr}
                      </button>
                      <span id={`part-desc-${part.id}`} className="sr-only">
                        {part.role} {part.material ? `Matériau : ${part.material}.` : ''} Ordre d’éclatement {part.explodeOrder}.
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleHide(part.id)}
                        aria-label={isHidden ? `Afficher ${part.labelFr}` : `Masquer ${part.labelFr}`}
                        aria-pressed={isHidden}
                        title={isHidden ? 'Afficher' : 'Masquer'}
                        className={`min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${
                          isHidden
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-[var(--label-2)] hover:text-[var(--label)]'
                        }`}
                      >
                        {isHidden ? (
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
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
