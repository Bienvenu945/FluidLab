import { Trash2 } from 'lucide-react';
import { MachineFamily } from '../../physics/types';
import { CustomGlbModelRecord } from '../../services/storage/customGlbStore';

const FAMILY_LABELS: Record<MachineFamily, string> = {
  pump: 'Pompe',
  turbine: 'Turbine',
  compressor: 'Compresseur',
};

interface CustomModelsSidebarProps {
  models: CustomGlbModelRecord[];
  activeModelId: string | null;
  onSelectModel: (id: string) => void;
  onDeleteModel: (record: CustomGlbModelRecord) => void;
}

export function CustomModelsSidebar({
  models,
  activeModelId,
  onSelectModel,
  onDeleteModel,
}: CustomModelsSidebarProps) {
  return (
    <aside className="xl:col-span-4 space-y-3" aria-label="Modèles .glb enregistrés">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--label-2)] px-1">
        Stockage IndexedDB ({models.length})
      </h3>
      <div className="space-y-2">
        {models.map((item) => {
          const isActive = item.id === activeModelId;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 transition-colors flex items-start justify-between gap-2 ${
                isActive
                  ? 'border-sky-600 bg-sky-500/8'
                  : 'border-[var(--separator)] bg-[var(--surface)] hover:border-[var(--tint)]/50'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectModel(item.id)}
                className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
              >
                <div className="text-sm font-semibold text-[var(--label)] truncate">
                  {item.name}
                </div>
                <div className="text-xs text-[var(--label-2)] font-mono truncate">
                  {FAMILY_LABELS[item.family]} | {item.definition.parts.length} pièces |{' '}
                  {item.triangleCount.toLocaleString('fr-FR')} tri |{' '}
                  {(item.byteLength / 1024).toFixed(0)} Ko
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteModel(item)}
                aria-label={`Supprimer ${item.name}`}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--label-2)] hover:text-rose-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
