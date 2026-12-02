import readXlsxFile from 'read-excel-file/browser';
import writeXlsxFile from 'write-excel-file/browser';
import {
  DatasetColumn,
  DatasetQualityIssue,
  DatasetQualityReport,
  MeasurementDataset,
  PumpCurvePoint,
} from '../../core/models';
import { QuantityType } from '../../physics/types';
import { normalizeUnitToken } from '../../physics/units/units';

export interface RawParsedSheet {
  sheetName: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | Date | null>>;
}

export interface ImportPreviewResult {
  fileName: string;
  sheets: RawParsedSheet[];
}

export function sanitizeSpreadsheetTextCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '""';
  }
  const safe = sanitizeSpreadsheetTextCell(String(value));
  return `"${safe.replace(/"/g, '""')}"`;
}

export function detectDelimiter(text: string): ';' | ',' | '\t' {
  const sampleLines = text.split(/\r?\n/).slice(0, 8).filter((l) => l.trim().length > 0);
  if (sampleLines.length === 0) return ';';
  const countChar = (ch: string) =>
    sampleLines.reduce((sum, line) => sum + line.split(ch).length - 1, 0);
  const semis = countChar(';');
  const tabs = countChar('\t');
  const commas = countChar(',');
  if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
  if (semis >= commas && semis > 0) return ';';
  return ',';
}

export function parseCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export const MAX_TABULAR_TEXT_CHARS = 2_000_000;
export const MAX_TABULAR_ROWS = 2_500;
export const MAX_TABULAR_COLS = 40;

export function parseDelimitedText(
  text: string,
  fileName = 'donnees.csv',
  forcedDelimiter?: ';' | ',' | '\t'
): RawParsedSheet {
  if (text.length > MAX_TABULAR_TEXT_CHARS) {
    throw new Error('Texte trop volumineux (> 2 Mo). Veuillez réduire la taille du tableau importé.');
  }
  const cleanText = text.replace(/^\uFEFF/, '');
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { sheetName: 'Feuille1', headers: [], rows: [] };
  }
  if (lines.length - 1 > MAX_TABULAR_ROWS) {
    throw new Error(`Trop de lignes (${lines.length - 1}). Limite de sécurité : ${MAX_TABULAR_ROWS} lignes.`);
  }
  const delimiter = forcedDelimiter || detectDelimiter(cleanText);
  const rawHeaders = parseCsvLine(lines[0], delimiter);
  if (rawHeaders.length > MAX_TABULAR_COLS) {
    throw new Error(`Trop de colonnes (${rawHeaders.length}). Limite de sécurité : ${MAX_TABULAR_COLS} colonnes.`);
  }
  const headers = rawHeaders.map((h, idx) => h || `Colonne_${idx + 1}`);
  const rows = lines.slice(1).map((line) => {
    const parsed = parseCsvLine(line, delimiter);
    return headers.map((_, colIdx) => {
      const val = parsed[colIdx] ?? '';
      return val === '' ? null : val;
    });
  });

  return {
    sheetName: fileName.replace(/\.[^.]+$/, '') || 'Import CSV',
    headers,
    rows,
  };
}

export async function parseUploadedTabularFile(file: File): Promise<ImportPreviewResult> {
  const maxBytes = 10 * 1024 * 1024; // 10 MB safety limit
  if (file.size > maxBytes) {
    throw new Error('Fichier trop volumineux (> 10 Mo). Veuillez importer un tableau de mesures inférieur à 10 Mo.');
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith('.xlsx')) {
    const sheets = await readXlsxFile(file);
    const parsedSheets: RawParsedSheet[] = sheets
      .filter((s) => s.data.length > 0)
      .slice(0, 20)
      .map((s) => {
        if (s.data.length - 1 > MAX_TABULAR_ROWS) {
          throw new Error(`La feuille « ${s.sheet} » dépasse la limite de ${MAX_TABULAR_ROWS} lignes.`);
        }
        const rawHeaders = (s.data[0] || []).slice(0, MAX_TABULAR_COLS);
        const headers = rawHeaders.map((h, idx) =>
          h !== null && h !== undefined && String(h).trim() !== ''
            ? String(h).trim()
            : `Colonne_${idx + 1}`
        );
        const rows = s.data.slice(1).map((row) =>
          headers.map((_, colIdx) => {
            const cell = row[colIdx];
            if (cell === undefined) return null;
            if (cell instanceof Date) return cell.toISOString().slice(0, 10);
            return cell;
          })
        );
        return { sheetName: s.sheet, headers, rows };
      });
    if (parsedSheets.length === 0) {
      throw new Error('Le classeur XLSX ne contient aucune feuille exploitable.');
    }
    return { fileName: file.name, sheets: parsedSheets };
  }

  if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
    const text = await file.text();
    const sheet = parseDelimitedText(text, file.name);
    if (sheet.headers.length === 0) {
      throw new Error('Le fichier texte/CSV est vide.');
    }
    return { fileName: file.name, sheets: [sheet] };
  }

  throw new Error('Format non pris en charge. Utilisez un fichier .csv, .tsv, .txt ou .xlsx.');
}

export function inferColumnMetadata(header: string, index: number): DatasetColumn {
  const trimmed = header.trim();
  // Match unit inside (...) or [...] e.g. "Débit Q (m3/h)" or "H [m]"
  const unitMatch = trimmed.match(/[\(\[]\s*([^\)\]]+)\s*[\)\]]/);
  const extractedUnit = unitMatch ? normalizeUnitToken(unitMatch[1]) : null;
  const label = trimmed.replace(/\s*[\(\[][^\)\]]+[\)\]]\s*/g, '').trim() || `Colonne ${index + 1}`;
  const lower = label.toLowerCase();

  let quantity: QuantityType | undefined;
  let symbol: string | undefined;
  let defaultUnit = extractedUnit || '-';

  if (lower.includes('débit') || lower.includes('debit') || lower === 'q' || lower.startsWith('q ')) {
    quantity = 'flowRate';
    symbol = 'Q';
    if (!extractedUnit) defaultUnit = 'm3/h';
  } else if (lower.includes('hauteur') || lower === 'h' || lower === 'hmt' || lower.startsWith('h ')) {
    quantity = 'length';
    symbol = 'H';
    if (!extractedUnit) defaultUnit = 'm';
  } else if (lower.includes('npshr') || lower.includes('npsha') || lower.includes('npsh')) {
    quantity = 'length';
    symbol = lower.includes('npsha') ? 'NPSHa' : 'NPSHr';
    if (!extractedUnit) defaultUnit = 'm';
  } else if (lower.includes('puissance') || lower === 'p' || lower.includes('p_abs') || lower.includes('pabs')) {
    quantity = 'power';
    symbol = 'P';
    if (!extractedUnit) defaultUnit = 'kW';
  } else if (lower.includes('rendement') || lower.includes('eta') || lower === 'η') {
    quantity = 'dimensionless';
    symbol = 'η';
    if (!extractedUnit) defaultUnit = '%';
  } else if (lower.includes('pression') || lower === 'dp' || lower === 'Δp' || lower.startsWith('p_')) {
    quantity = 'pressure';
    symbol = 'p';
    if (!extractedUnit) defaultUnit = 'kPa';
  } else if (lower.includes('vitesse') && (lower.includes('rot') || lower.includes('tr') || lower.includes('rpm'))) {
    quantity = 'rotationalSpeed';
    symbol = 'N';
    if (!extractedUnit) defaultUnit = 'rpm';
  } else if (lower.includes('vitesse') || lower === 'v') {
    quantity = 'velocity';
    symbol = 'v';
    if (!extractedUnit) defaultUnit = 'm/s';
  } else if (lower.includes('diam') || lower === 'd') {
    quantity = 'length';
    symbol = 'D';
    if (!extractedUnit) defaultUnit = 'mm';
  } else if (lower.includes('reynolds') || lower === 're') {
    quantity = 'dimensionless';
    symbol = 'Re';
  }

  return {
    id: `col_${index}`,
    key: `col_${index}`,
    label,
    symbol,
    quantity,
    unit: defaultUnit,
    dataType: 'number',
  };
}

export function coerceCellToNumber(val: unknown): { num: number | null; isMissing: boolean; isError: boolean } {
  if (val === null || val === undefined) return { num: null, isMissing: true, isError: false };
  if (typeof val === 'number') {
    return Number.isFinite(val)
      ? { num: val, isMissing: false, isError: false }
      : { num: null, isMissing: false, isError: true };
  }
  const str = String(val).trim();
  if (str === '' || str.toUpperCase() === 'NA' || str.toUpperCase() === 'N/A' || str === '-') {
    return { num: null, isMissing: true, isError: false };
  }
  // Support spaces as thousand separators & French decimal commas
  const normalized = str.replace(/\s+/g, '').replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return { num: null, isMissing: false, isError: true };
  }
  return { num: parsed, isMissing: false, isError: false };
}

export function analyzeDatasetQuality(
  columns: DatasetColumn[],
  rawRows: Array<Record<string, number | string | null>>
): DatasetQualityReport {
  const issues: DatasetQualityIssue[] = [];
  let missingCount = 0;
  let nonNumericCount = 0;
  let validRows = 0;
  const seenSignatures = new Set<string>();
  const duplicateRowIndices: number[] = [];

  rawRows.forEach((row, rowIndex) => {
    let rowHasError = false;
    const sigParts: string[] = [];

    columns.forEach((col) => {
      const val = row[col.key];
      if (col.dataType === 'number') {
        const res = coerceCellToNumber(val);
        if (res.isMissing) {
          missingCount++;
          rowHasError = true;
          issues.push({
            rowIndex,
            columnKey: col.key,
            severity: 'warning',
            code: 'missing',
            message: `Ligne ${rowIndex + 1}, colonne « ${col.label} » : valeur manquante.`,
          });
          sigParts.push('NULL');
        } else if (res.isError) {
          nonNumericCount++;
          rowHasError = true;
          issues.push({
            rowIndex,
            columnKey: col.key,
            severity: 'error',
            code: 'non_numeric',
            message: `Ligne ${rowIndex + 1}, colonne « ${col.label} » : texte non numérique (« ${String(val)} »).`,
          });
          sigParts.push(String(val));
        } else {
          sigParts.push(String(res.num));
          if (
            res.num !== null &&
            res.num < 0 &&
            (col.quantity === 'flowRate' || col.quantity === 'power' || col.quantity === 'density')
          ) {
            issues.push({
              rowIndex,
              columnKey: col.key,
              severity: 'warning',
              code: 'physical_range',
              message: `Ligne ${rowIndex + 1}, colonne « ${col.label} » : valeur négative (${res.num}) inhabituelle pour cette grandeur.`,
            });
          }
        }
      } else {
        const s = val === null || val === undefined ? '' : String(val).trim();
        if (!s) {
          missingCount++;
          issues.push({
            rowIndex,
            columnKey: col.key,
            severity: 'warning',
            code: 'missing',
            message: `Ligne ${rowIndex + 1}, colonne « ${col.label} » : cellule vide.`,
          });
        }
        sigParts.push(s);
      }
    });

    const sig = sigParts.join('|');
    if (seenSignatures.has(sig) && sigParts.some((p) => p !== 'NULL' && p !== '')) {
      duplicateRowIndices.push(rowIndex);
      issues.push({
        rowIndex,
        columnKey: columns[0]?.key || 'col_0',
        severity: 'warning',
        code: 'duplicate',
        message: `Ligne ${rowIndex + 1} : doublon exact détecté avec une ligne précédente.`,
      });
    } else {
      seenSignatures.add(sig);
    }

    if (!rowHasError) validRows++;
  });

  return {
    totalRows: rawRows.length,
    validRows,
    missingCount,
    nonNumericCount,
    duplicateRowIndices,
    issues: issues.slice(0, 120),
  };
}

export function buildDatasetFromSheet(
  sheet: RawParsedSheet,
  name: string,
  fileName?: string,
  description = ''
): MeasurementDataset {
  const columns = sheet.headers.map((h, idx) => {
    const inferred = inferColumnMetadata(h, idx);
    // Check if column is primarily text across first 10 rows
    const sampleVals = sheet.rows.slice(0, 10).map((r) => r[idx]).filter((v) => v !== null && v !== '');
    const numericCount = sampleVals.filter((v) => !coerceCellToNumber(v).isError).length;
    if (sampleVals.length > 0 && numericCount === 0) {
      return { ...inferred, dataType: 'text' as const };
    }
    return inferred;
  });

  const rows: Array<Record<string, number | string | null>> = sheet.rows.map((r) => {
    const obj: Record<string, number | string | null> = {};
    columns.forEach((col, idx) => {
      const raw = r[idx];
      if (col.dataType === 'number') {
        const coerced = coerceCellToNumber(raw);
        if (coerced.isMissing) obj[col.key] = null;
        else if (coerced.isError) obj[col.key] = String(raw);
        else obj[col.key] = coerced.num;
      } else {
        obj[col.key] = raw === null || raw === undefined ? null : String(raw);
      }
    });
    return obj;
  });

  return {
    id: `ds_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || sheet.sheetName || 'Jeu de mesures',
    description,
    provenance: fileName ? 'user_import' : 'manual_entry',
    sourceDetail: fileName ? `Import ${fileName} (${sheet.sheetName})` : 'Saisie manuelle dans FLUIDLAB',
    fileName,
    sheetName: sheet.sheetName,
    importedAt: new Date().toISOString(),
    columns,
    rows,
    quality: analyzeDatasetQuality(columns, rows),
  };
}

export function exportDatasetToCsv(dataset: MeasurementDataset): void {
  const header = dataset.columns
    .map((c) => sanitizeCsvCell(c.unit && c.unit !== '-' ? `${c.label} (${c.unit})` : c.label))
    .join(';');
  const lines = dataset.rows.map((row) =>
    dataset.columns.map((c) => sanitizeCsvCell(row[c.key] ?? '')).join(';')
  );
  const csvContent = `\uFEFF${header}\n${lines.join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = dataset.name.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60) || 'donnees_fluidlab';
  link.download = `${safeName.toLowerCase()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportDatasetToXlsx(dataset: MeasurementDataset): Promise<void> {
  const headerRow = dataset.columns.map((c) => ({
    value: sanitizeSpreadsheetTextCell(c.unit && c.unit !== '-' ? `${c.label} (${c.unit})` : c.label),
    fontWeight: 'bold' as const,
  }));

  const dataRows = dataset.rows.map((row) =>
    dataset.columns.map((c) => {
      const val = row[c.key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        return { type: Number, value: val };
      }
      if (val === null || val === undefined || val === '') {
        return { value: '' };
      }
      return { type: String, value: sanitizeSpreadsheetTextCell(String(val)) };
    })
  );

  const safeName = dataset.name.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60) || 'donnees_fluidlab';
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: dataset.name.slice(0, 30) || 'Données',
  }).toFile(`${safeName.toLowerCase()}.xlsx`);
}

export function extractPumpPointsFromDataset(
  dataset: MeasurementDataset,
  mapping: {
    qKey: string;
    hKey: string;
    pKey?: string;
    etaKey?: string;
    npshrKey?: string;
  }
): PumpCurvePoint[] {
  return dataset.rows.map((row, idx) => {
    const q = coerceCellToNumber(row[mapping.qKey]).num;
    const h = coerceCellToNumber(row[mapping.hKey]).num;
    const pAbs = mapping.pKey ? coerceCellToNumber(row[mapping.pKey]).num : null;
    const etaPercent = mapping.etaKey ? coerceCellToNumber(row[mapping.etaKey]).num : null;
    const npshr = mapping.npshrKey ? coerceCellToNumber(row[mapping.npshrKey]).num : null;
    return {
      id: `imp_pt_${Date.now()}_${idx}`,
      q,
      h,
      pAbs,
      etaPercent,
      npshr,
      provenance: dataset.provenance,
    };
  });
}
