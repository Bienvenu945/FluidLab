import { Plus, Trash2 } from 'lucide-react';
import { DatasetColumn, MeasurementDataset } from '../../core/models';
import { QuantityType } from '../../physics/types';
import { SI_UNITS, getUnitsForQuantity } from '../../physics/units/units';

const QUANTITY_OPTIONS: Array<{ value: '' | QuantityType; label: string }> = [
  { value: '', label: 'Autre / Générique' },
  { value: 'flowRate', label: 'Débit volumique (Q)' },
  { value: 'length', label: 'Longueur / Hauteur / NPSH (H, D, L)' },
  { value: 'pressure', label: 'Pression (p, Δp)' },
  { value: 'power', label: 'Puissance (P)' },
  { value: 'velocity', label: 'Vitesse (v)' },
  { value: 'density', label: 'Masse volumique (ρ)' },
  { value: 'rotationalSpeed', label: 'Vitesse rotation (N)' },
  { value: 'dimensionless', label: 'Adimensionnel / % (Re, η)' },
];

interface DatasetTablePanelProps {
  dataset: MeasurementDataset;
  onAddRow: () => void;
  onDeleteRow: (rowIdx: number) => void;
  onUpdateCell: (rowIndex: number, colKey: string, rawVal: string) => void;
  onUpdateColumn: (colKey: string, patch: Partial<DatasetColumn>) => void;
}

export function DatasetTablePanel({
  dataset,
  onAddRow,
  onDeleteRow,
  onUpdateCell,
  onUpdateColumn,
}: DatasetTablePanelProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Tableau éditable et typage des unités
        </h2>
        <button
          type="button"
          onClick={onAddRow}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter une ligne</span>
        </button>
      </div>

      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2 px-2 text-slate-400 font-mono">#</th>
              {dataset.columns.map((col) => (
                <th key={col.key} className="p-2 min-w-[140px]">
                  <input
                    type="text"
                    value={col.label}
                    onChange={(e) => onUpdateColumn(col.key, { label: e.target.value })}
                    className="w-full font-semibold text-slate-800 dark:text-slate-200 bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-sky-500 focus:outline-none pb-0.5"
                  />
                  <div className="flex gap-1 mt-1">
                    <select
                      value={col.quantity || ''}
                      onChange={(e) => {
                        const q = (e.target.value || undefined) as QuantityType | undefined;
                        onUpdateColumn(col.key, {
                          quantity: q,
                          unit: q ? SI_UNITS[q] : col.unit,
                        });
                      }}
                      className="text-[10px] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 max-w-[95px]"
                    >
                      {QUANTITY_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={col.unit}
                      onChange={(e) => onUpdateColumn(col.key, { unit: e.target.value })}
                      className="text-[10px] font-mono px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {col.quantity ? (
                        getUnitsForQuantity(col.quantity).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.symbol}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="-">-</option>
                          <option value="%">%</option>
                          <option value="m">m</option>
                          <option value="m3/h">m³/h</option>
                          <option value="L/s">L/s</option>
                          <option value="kW">kW</option>
                          <option value="kPa">kPa</option>
                          <option value="bar">bar</option>
                        </>
                      )}
                    </select>
                  </div>
                </th>
              ))}
              <th className="py-2 px-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
            {dataset.rows.map((row, rIdx) => {
              const isDup = dataset.quality.duplicateRowIndices.includes(rIdx);
              return (
                <tr key={rIdx} className={isDup ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''}>
                  <td className="py-1.5 px-2 text-slate-400">{rIdx + 1}</td>
                  {dataset.columns.map((col) => {
                    const val = row[col.key];
                    const hasTypeErr = col.dataType === 'number' && typeof val === 'string';
                    return (
                      <td key={col.key} className="p-1">
                        <input
                          type="text"
                          value={val === null || val === undefined ? '' : String(val)}
                          onChange={(e) => onUpdateCell(rIdx, col.key, e.target.value)}
                          placeholder="—"
                          className={`w-full px-2 py-1 text-xs rounded border bg-white dark:bg-slate-950 ${
                            hasTypeErr
                              ? 'border-rose-400 text-rose-700 dark:text-rose-300'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="p-1 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteRow(rIdx)}
                      aria-label="Supprimer la ligne"
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
