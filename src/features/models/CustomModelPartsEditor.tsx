import { useState } from 'react';
import { Focus, SlidersHorizontal } from 'lucide-react';
import { MachinePart, MachinePartGroup } from '../../physics/types';
import {
  MACHINE_PART_GROUP_LABELS,
  MACHINE_PART_GROUP_ORDER,
} from '../../physics/machines/common';

interface CustomModelPartsEditorProps {
  title: string;
  parts: MachinePart[];
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
  onUpdatePart: (updatedPart: MachinePart) => void;
}

export function CustomModelPartsEditor({
  title,
  parts,
  selectedPartId,
  onSelectPart,
  onUpdatePart,
}: CustomModelPartsEditorProps) {
  const [filterText, setFilterText] = useState('');

  const filtered = parts.filter((p) => {
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return (
      p.labelFr.toLowerCase().includes(q) ||
      p.meshName.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q)
    );
  });

  const handleVectorAxis = (part: MachinePart, axisIdx: 0 | 1 | 2, val: number) => {
    const nextVec: [number, number, number] = [...part.explodeVector] as [number, number, number];
    nextVec[axisIdx] = Number.isFinite(val) ? val : 0;
    onUpdatePart({ ...part, explodeVector: nextVec });
  };

  return (
    <section
      aria-label={title}
      className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-[var(--separator)] bg-[var(--surface-2)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--tint)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--label)]">
              {title} ({parts.length})
            </h3>
            <p className="text-xs text-[var(--label-2)]">
              Renommez les pièces détectées, ajustez le vecteur [X, Y, Z], la distance et l’ordre d’éclatement.
            </p>
          </div>
        </div>
        <input
          type="search"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filtrer une pièce ou nœud…"
          aria-label="Filtrer la liste des pièces"
          className="px-3 py-1.5 text-xs rounded-lg border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] min-w-[200px]"
        />
      </div>

      <div className="divide-y divide-[var(--separator)] max-h-[460px] overflow-y-auto">
        {filtered.map((part) => {
          const isSelected = selectedPartId === part.id;
          return (
            <div
              key={part.id}
              className={`p-4 space-y-3 transition-colors ${
                isSelected ? 'bg-sky-500/8' : 'bg-[var(--surface)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-mono text-[var(--label-2)] tabular-nums">
                    #{part.explodeOrder}
                  </span>
                  <span className="text-xs font-mono text-[var(--label-2)] truncate">
                    {part.meshName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPart(part.id)}
                  className={`min-h-[34px] px-2.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-[var(--surface-2)] border-[var(--separator)] text-[var(--label)] hover:border-[var(--tint)]'
                  }`}
                >
                  <Focus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isSelected ? 'Sélectionnée en 3D' : 'Cibler en 3D'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
                <label className="md:col-span-4 space-y-1">
                  <span className="block text-[11px] font-medium text-[var(--label-2)]">
                    Nom affiché
                  </span>
                  <input
                    type="text"
                    key={`label_${part.id}_${part.labelFr}`}
                    defaultValue={part.labelFr}
                    onBlur={(e) => {
                      const next = e.target.value.trim();
                      if (next && next !== part.labelFr) {
                        onUpdatePart({ ...part, labelFr: next });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </label>

                <label className="md:col-span-3 space-y-1">
                  <span className="block text-[11px] font-medium text-[var(--label-2)]">
                    Sous-ensemble
                  </span>
                  <select
                    value={part.group}
                    onChange={(e) =>
                      onUpdatePart({ ...part, group: e.target.value as MachinePartGroup })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  >
                    {MACHINE_PART_GROUP_ORDER.map((g) => (
                      <option key={g} value={g}>
                        {MACHINE_PART_GROUP_LABELS[g]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="md:col-span-5 space-y-1">
                  <span className="block text-[11px] font-medium text-[var(--label-2)]">
                    Rôle mécanique / matériau
                  </span>
                  <input
                    type="text"
                    key={`role_${part.id}_${part.role}`}
                    defaultValue={part.role}
                    onBlur={(e) => {
                      const next = e.target.value.trim();
                      if (next !== part.role) {
                        onUpdatePart({ ...part, role: next || 'Organe mécanique importé.' });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="block text-[11px] text-[var(--label-2)]">Vecteur X</span>
                  <input
                    type="number"
                    step="0.1"
                    value={part.explodeVector[0]}
                    onChange={(e) => handleVectorAxis(part, 0, Number(e.target.value))}
                    className="w-full px-2 py-1 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] font-mono tabular-nums text-[var(--label)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-[var(--label-2)]">Vecteur Y</span>
                  <input
                    type="number"
                    step="0.1"
                    value={part.explodeVector[1]}
                    onChange={(e) => handleVectorAxis(part, 1, Number(e.target.value))}
                    className="w-full px-2 py-1 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] font-mono tabular-nums text-[var(--label)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-[var(--label-2)]">Vecteur Z</span>
                  <input
                    type="number"
                    step="0.1"
                    value={part.explodeVector[2]}
                    onChange={(e) => handleVectorAxis(part, 2, Number(e.target.value))}
                    className="w-full px-2 py-1 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] font-mono tabular-nums text-[var(--label)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-[var(--label-2)]">Distance (m)</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="6"
                    value={part.explodeDistance}
                    onChange={(e) =>
                      onUpdatePart({
                        ...part,
                        explodeDistance: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] font-mono tabular-nums text-[var(--label)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-[var(--label-2)]">Ordre</span>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={part.explodeOrder}
                    onChange={(e) =>
                      onUpdatePart({
                        ...part,
                        explodeOrder: Math.max(1, Math.round(Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full px-2 py-1 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] font-mono tabular-nums text-[var(--label)]"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
