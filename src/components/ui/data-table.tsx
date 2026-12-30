import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

export interface EngineeringColumn<T> {
  id: string;
  header: ReactNode;
  unit?: string;
  align?: 'left' | 'right';
  numeric?: boolean;
  sortValue?: (row: T) => number | string;
  cell: (row: T) => ReactNode;
  cellClassName?: (row: T) => string | undefined;
  isRowHeader?: boolean;
}

interface EngineeringDataTableProps<T> {
  data: T[];
  columns: EngineeringColumn<T>[];
  getRowKey: (row: T, index: number) => string | number;
  caption: string;
  toolbarLabel: string;
  toolbarMeta?: string;
  emptyMessage?: string;
  minWidthClassName?: string;
}

type SortDirection = 'asc' | 'desc';

/**
 * Kibo UI-inspired engineering data table backed by shadcn Table primitives.
 * Enforces aligned tabular-nums, keyboard-accessible column sorting, and crisp 1px rules.
 */
export function EngineeringDataTable<T>({
  data,
  columns,
  getRowKey,
  caption,
  toolbarLabel,
  toolbarMeta,
  emptyMessage = 'Aucune donnée à afficher.',
  minWidthClassName = 'min-w-[720px]',
}: EngineeringDataTableProps<T>) {
  const [sortState, setSortState] = useState<{ columnId: string; direction: SortDirection } | null>(
    null
  );

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.id === sortState.columnId);
    if (!col?.sortValue) return data;
    const getter = col.sortValue;
    const factor = sortState.direction === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * factor;
      }
      return String(av).localeCompare(String(bv), 'fr', { numeric: true }) * factor;
    });
  }, [data, columns, sortState]);

  const toggleSort = (columnId: string) => {
    setSortState((prev) => {
      if (!prev || prev.columnId !== columnId) {
        return { columnId, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { columnId, direction: 'desc' };
      }
      return null;
    });
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--separator)] bg-[var(--surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--separator)] bg-[var(--surface-2)]/80 px-3.5 py-2.5">
        <span className="text-xs font-semibold text-[var(--label)]">{toolbarLabel}</span>
        {toolbarMeta && (
          <span className="text-xs text-[var(--label-2)]">{toolbarMeta}</span>
        )}
      </div>

      <Table className={minWidthClassName}>
        <TableCaption>{caption}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const isRight = col.align === 'right' || (col.numeric && col.align !== 'left');
              const isSorted = sortState?.columnId === col.id;
              const SortIcon =
                isSorted && sortState.direction === 'asc'
                  ? ArrowUp
                  : isSorted && sortState.direction === 'desc'
                    ? ArrowDown
                    : ArrowUpDown;

              return (
                <TableHead
                  key={col.id}
                  scope="col"
                  aria-sort={
                    isSorted
                      ? sortState.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : col.sortValue
                        ? 'none'
                        : undefined
                  }
                  className={cn(isRight ? 'text-right' : 'text-left')}
                >
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-semibold transition-colors hover:text-[var(--tint)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring)]',
                        isRight ? 'ml-auto flex-row-reverse' : '',
                        isSorted ? 'text-[var(--tint)]' : 'text-[var(--label-2)]'
                      )}
                    >
                      <span>{col.header}</span>
                      {col.unit && (
                        <span className="font-mono font-normal text-[var(--label-2)]">
                          ({col.unit})
                        </span>
                      )}
                      <SortIcon className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <span>{col.header}</span>
                      {col.unit && (
                        <span className="font-mono font-normal text-[var(--label-2)]">
                          ({col.unit})
                        </span>
                      )}
                    </span>
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedData.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-6 text-center text-xs text-[var(--label-2)]">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            sortedData.map((row, rowIndex) => (
              <TableRow
                key={getRowKey(row, rowIndex)}
                className={rowIndex % 2 === 1 ? 'bg-[var(--surface-2)]/45' : 'bg-[var(--surface)]'}
              >
                {columns.map((col) => {
                  const isRight = col.align === 'right' || (col.numeric && col.align !== 'left');
                  const commonClass = cn(
                    isRight ? 'text-right' : 'text-left',
                    col.numeric && 'font-mono tabular-nums',
                    col.cellClassName?.(row)
                  );
                  if (col.isRowHeader) {
                    return (
                      <th
                        key={col.id}
                        scope="row"
                        className={cn(
                          'whitespace-nowrap border-b border-[var(--separator)]/70 px-3.5 py-3 align-middle text-xs font-semibold text-[var(--label)]',
                          commonClass
                        )}
                      >
                        {col.cell(row)}
                      </th>
                    );
                  }
                  return (
                    <TableCell key={col.id} className={commonClass}>
                      {col.cell(row)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
