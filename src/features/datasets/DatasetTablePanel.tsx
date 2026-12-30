import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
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
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold">
          Tableau éditable et typage des unités
        </CardTitle>
        <CardAction>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddRow}
          >
            <Plus className="h-3.5 w-3.5 text-[var(--tint)]" />
            <span>Ajouter une ligne</span>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="overflow-hidden rounded-xl border border-[var(--separator)]">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 px-2.5 font-mono">#</TableHead>
                {dataset.columns.map((col) => (
                  <TableHead key={col.key} className="min-w-[150px] p-2.5 align-top">
                    <input
                      type="text"
                      value={col.label}
                      onChange={(e) => onUpdateColumn(col.key, { label: e.target.value })}
                      className="w-full border-b border-[var(--separator)] bg-transparent pb-0.5 text-xs font-semibold text-[var(--label)] focus:border-[var(--tint)] focus:outline-none"
                    />
                    <div className="mt-1.5 flex gap-1">
                      <select
                        value={col.quantity || ''}
                        onChange={(e) => {
                          const q = (e.target.value || undefined) as QuantityType | undefined;
                          onUpdateColumn(col.key, {
                            quantity: q,
                            unit: q ? SI_UNITS[q] : col.unit,
                          });
                        }}
                        className="max-w-[100px] rounded-md border border-[var(--separator)] bg-[var(--surface)] px-1.5 py-0.5 text-xs text-[var(--label)]"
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
                        className="rounded-md border border-[var(--separator)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--label)]"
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
                  </TableHead>
                ))}
                <TableHead className="w-10 px-2" />
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono tabular-nums">
              {dataset.rows.map((row, rIdx) => {
                const isDup = dataset.quality.duplicateRowIndices.includes(rIdx);
                return (
                  <TableRow
                    key={rIdx}
                    className={isDup ? 'bg-amber-500/10' : rIdx % 2 === 1 ? 'bg-[var(--surface-2)]/45' : ''}
                  >
                    <TableCell className="px-2.5 py-1.5 text-[var(--label-2)]">{rIdx + 1}</TableCell>
                    {dataset.columns.map((col) => {
                      const val = row[col.key];
                      const hasTypeErr = col.dataType === 'number' && typeof val === 'string';
                      return (
                        <TableCell key={col.key} className="p-1.5">
                          <input
                            type="text"
                            value={val === null || val === undefined ? '' : String(val)}
                            onChange={(e) => onUpdateCell(rIdx, col.key, e.target.value)}
                            placeholder="—"
                            className={`w-full rounded-lg border bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--label)] focus:border-[var(--tint)] focus:outline-none ${
                              hasTypeErr
                                ? 'border-rose-400 text-rose-700 dark:text-rose-300'
                                : 'border-[var(--separator)]'
                            }`}
                          />
                        </TableCell>
                      );
                    })}
                    <TableCell className="p-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRow(rIdx)}
                        aria-label="Supprimer la ligne"
                        className="rounded-lg p-1.5 text-[var(--label-2)] transition-colors hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
