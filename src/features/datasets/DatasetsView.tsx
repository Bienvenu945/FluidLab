import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DatasetColumn,
  MeasurementDataset,
  PROVENANCE_LABELS,
  PumpStudyRecord,
} from '../../core/models';
import { SI_UNITS, getUnitsForQuantity } from '../../physics/units/units';
import { QuantityType } from '../../physics/types';
import {
  ImportPreviewResult,
  analyzeDatasetQuality,
  buildDatasetFromSheet,
  exportDatasetToCsv,
  exportDatasetToXlsx,
  extractPumpPointsFromDataset,
  parseDelimitedText,
  parseUploadedTabularFile,
} from '../../services/data/tabularImport';
import { MathText } from '../../components/scientific/MathFormula';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';

interface DatasetsViewProps {
  datasets: MeasurementDataset[];
  settings: FluidLabSettings;
  onSaveDataset: (dataset: MeasurementDataset) => void;
  onDeleteDataset: (id: string) => void;
  onCreatePumpFromDataset: (study: PumpStudyRecord) => void;
}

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

export function DatasetsView({
  datasets,
  settings,
  onSaveDataset,
  onDeleteDataset,
  onCreatePumpFromDataset,
}: DatasetsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(datasets[0]?.id ?? null);
  const [importPreview, setImportPreview] = useState<ImportPreviewResult | null>(null);
  const [selectedSheetIdx, setSelectedSheetIdx] = useState(0);
  const [previewName, setPreviewName] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  // Chart Axis Selection
  const [xColKey, setXColKey] = useState<string>('');
  const [yColKey, setYColKey] = useState<string>('');
  const [yCol2Key, setYCol2Key] = useState<string>('');

  // Pump mapping modal state
  const [showPumpMapper, setShowPumpMapper] = useState(false);
  const [mapQ, setMapQ] = useState('');
  const [mapH, setMapH] = useState('');
  const [mapP, setMapP] = useState('');
  const [mapEta, setMapEta] = useState('');
  const [mapNpshr, setMapNpshr] = useState('');

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === selectedId) || datasets[0] || null,
    [datasets, selectedId]
  );

  const numericColumns = useMemo(
    () => (activeDataset ? activeDataset.columns.filter((c) => c.dataType === 'number') : []),
    [activeDataset]
  );

  const resolvedXKey = numericColumns.some((c) => c.key === xColKey)
    ? xColKey
    : numericColumns[0]?.key || '';
  const resolvedYKey = numericColumns.some((c) => c.key === yColKey)
    ? yColKey
    : numericColumns[1]?.key || numericColumns[0]?.key || '';
  const resolvedY2Key = numericColumns.some((c) => c.key === yCol2Key) ? yCol2Key : '';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const preview = await parseUploadedTabularFile(file);
      setImportPreview(preview);
      setSelectedSheetIdx(0);
      setPreviewName(file.name.replace(/\.[^.]+$/, ''));
      setPasteMode(false);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Erreur lors de la lecture du fichier.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePreviewPaste = () => {
    setImportError(null);
    if (!pasteText.trim()) {
      setImportError('Veuillez coller des données tabulaires (en-tête en 1re ligne).');
      return;
    }
    try {
      const sheet = parseDelimitedText(pasteText, 'Saisie_collee.csv');
      if (sheet.headers.length === 0 || sheet.rows.length === 0) {
        setImportError('Format non reconnu : au moins une ligne d’en-tête et une ligne de mesure sont requises.');
        return;
      }
      setImportPreview({ fileName: 'Texte collé', sheets: [sheet] });
      setSelectedSheetIdx(0);
      setPreviewName('Tableau collé');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Format tabulaire invalide ou trop volumineux.');
    }
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    const sheet = importPreview.sheets[selectedSheetIdx];
    if (!sheet) return;
    const ds = buildDatasetFromSheet(
      sheet,
      previewName || sheet.sheetName,
      importPreview.fileName === 'Texte collé' ? undefined : importPreview.fileName
    );
    onSaveDataset(ds);
    setSelectedId(ds.id);
    setImportPreview(null);
    setPasteMode(false);
    setPasteText('');
  };

  const handleCreateBlankDataset = () => {
    const cols: DatasetColumn[] = [
      { id: 'col_0', key: 'col_0', label: 'Débit Q', symbol: 'Q', quantity: 'flowRate', unit: 'm3/h', dataType: 'number' },
      { id: 'col_1', key: 'col_1', label: 'Hauteur H', symbol: 'H', quantity: 'length', unit: 'm', dataType: 'number' },
      { id: 'col_2', key: 'col_2', label: 'Puissance P_abs', symbol: 'P', quantity: 'power', unit: 'kW', dataType: 'number' },
    ];
    const rows = [
      { col_0: null, col_1: null, col_2: null },
      { col_0: null, col_1: null, col_2: null },
      { col_0: null, col_1: null, col_2: null },
    ];
    const ds: MeasurementDataset = {
      id: `ds_${Date.now()}`,
      name: 'Nouveau tableau de mesures',
      description: 'Saisie manuelle directe',
      provenance: 'manual_entry',
      sourceDetail: 'Créé manuellement dans FLUIDLAB',
      importedAt: new Date().toISOString(),
      columns: cols,
      rows,
      quality: analyzeDatasetQuality(cols, rows),
    };
    onSaveDataset(ds);
    setSelectedId(ds.id);
  };

  const handleLoadReferenceSample = () => {
    const sampleCsv = [
      'Débit Q (m3/h);Hauteur H (m);Puissance P_abs (kW);Rendement (%) ;NPSHr (m)',
      '0;48.5;5.1;;',
      '20;47.8;6.4;40.7;1.4',
      '40;45.6;8.1;61.3;1.7',
      '60;41.8;9.6;71.2;2.2',
      '80;36.2;10.9;72.4;3.1',
      '100;28.5;11.7;66.4;4.6',
      '120;18.4;12.0;50.1;6.8',
    ].join('\n');
    const sheet = parseDelimitedText(sampleCsv, 'banc_centrifuge_exemple.csv', ';');
    const ds = buildDatasetFromSheet(
      sheet,
      'Exemple banc pompe centrifuge (référence pédagogique)',
      undefined,
      'Jeu de démonstration pour tester les graphes, le contrôle qualité et le module Pompes.'
    );
    ds.provenance = 'reference_source';
    ds.sourceDetail = 'Jeu de démonstration interne FLUIDLAB (à remplacer par vos mesures réelles)';
    onSaveDataset(ds);
    setSelectedId(ds.id);
  };

  const updateCell = (rowIndex: number, colKey: string, rawVal: string) => {
    if (!activeDataset) return;
    const col = activeDataset.columns.find((c) => c.key === colKey);
    const updatedRows = activeDataset.rows.map((r, idx) => {
      if (idx !== rowIndex) return r;
      if (col?.dataType === 'number') {
        const trimmed = rawVal.trim();
        if (trimmed === '') return { ...r, [colKey]: null };
        const n = Number(trimmed.replace(',', '.'));
        return { ...r, [colKey]: Number.isFinite(n) ? n : trimmed };
      }
      return { ...r, [colKey]: rawVal };
    });
    onSaveDataset({
      ...activeDataset,
      rows: updatedRows,
      quality: analyzeDatasetQuality(activeDataset.columns, updatedRows),
    });
  };

  const handleAddRow = () => {
    if (!activeDataset) return;
    const newRow: Record<string, number | string | null> = {};
    activeDataset.columns.forEach((c) => {
      newRow[c.key] = null;
    });
    const updatedRows = [...activeDataset.rows, newRow];
    onSaveDataset({
      ...activeDataset,
      rows: updatedRows,
      quality: analyzeDatasetQuality(activeDataset.columns, updatedRows),
    });
  };

  const handleDeleteRow = (rowIdx: number) => {
    if (!activeDataset) return;
    const updatedRows = activeDataset.rows.filter((_, idx) => idx !== rowIdx);
    onSaveDataset({
      ...activeDataset,
      rows: updatedRows,
      quality: analyzeDatasetQuality(activeDataset.columns, updatedRows),
    });
  };

  const handleRemoveDuplicates = () => {
    if (!activeDataset || activeDataset.quality.duplicateRowIndices.length === 0) return;
    const dupSet = new Set(activeDataset.quality.duplicateRowIndices);
    const updatedRows = activeDataset.rows.filter((_, idx) => !dupSet.has(idx));
    onSaveDataset({
      ...activeDataset,
      rows: updatedRows,
      quality: analyzeDatasetQuality(activeDataset.columns, updatedRows),
    });
  };

  const handleUpdateColumn = (colKey: string, patch: Partial<DatasetColumn>) => {
    if (!activeDataset) return;
    const updatedCols = activeDataset.columns.map((c) => (c.key === colKey ? { ...c, ...patch } : c));
    onSaveDataset({
      ...activeDataset,
      columns: updatedCols,
      quality: analyzeDatasetQuality(updatedCols, activeDataset.rows),
    });
  };

  const openPumpMapping = () => {
    if (!activeDataset) return;
    const findMatch = (keywords: string[]) =>
      activeDataset.columns.find((c) => keywords.some((k) => c.label.toLowerCase().includes(k) || (c.symbol || '').toLowerCase() === k))?.key || '';
    setMapQ(findMatch(['débit', 'debit', 'q']) || activeDataset.columns[0]?.key || '');
    setMapH(findMatch(['hauteur', 'hmt', 'h']) || activeDataset.columns[1]?.key || '');
    setMapP(findMatch(['puissance', 'p_abs', 'pabs', 'p']));
    setMapEta(findMatch(['rendement', 'eta', 'η']));
    setMapNpshr(findMatch(['npshr', 'npsh']));
    setShowPumpMapper(true);
  };

  const handleSendToPumpModule = () => {
    if (!activeDataset || !mapQ || !mapH) return;
    const qCol = activeDataset.columns.find((c) => c.key === mapQ);
    const allowedQUnits = new Set(['m3/h', 'L/s', 'L/min', 'm3/s']);
    const qUnit = qCol && allowedQUnits.has(qCol.unit) ? (qCol.unit as PumpStudyRecord['qUnit']) : 'm3/h';

    const points = extractPumpPointsFromDataset(activeDataset, {
      qKey: mapQ,
      hKey: mapH,
      pKey: mapP || undefined,
      etaKey: mapEta || undefined,
      npshrKey: mapNpshr || undefined,
    });

    const newStudy: PumpStudyRecord = {
      id: `pump_${Date.now()}`,
      name: activeDataset.name,
      manufacturer: 'Import utilisateur',
      modelRef: activeDataset.fileName || activeDataset.sourceDetail,
      provenance: activeDataset.provenance,
      sourceNote: `Issu du jeu de données « ${activeDataset.name} »`,
      qUnit,
      hUnit: 'm',
      pUnit: 'kW',
      ratedSpeedRpm: 1450,
      impellerDiameterMm: 220,
      fluidName: 'Eau pure (20 °C)',
      fluidDensityKgM3: 998.2,
      fluidViscosityPaS: 1.002e-3,
      points,
      network: {
        mode: 'physical_pipe',
        staticHeadM: 18,
        deltaPressureKpa: 0,
        pipeDiameterMm: 100,
        pipeLengthM: 120,
        roughnessMm: 0.045,
        kSingular: 4,
        quadCoeffK: 0.003,
        customPoints: [],
      },
      suction: {
        pAtmKpa: 101.325,
        pTankRelKpa: 0,
        zSuctionM: 1.5,
        hfSuctionM: 0.6,
        vaporPressureKpa: 2.339,
      },
      updatedAt: new Date().toISOString(),
    };

    setShowPumpMapper(false);
    onCreatePumpFromDataset(newStudy);
  };

  const chartSeries = useMemo(() => {
    if (!activeDataset || !resolvedXKey || !resolvedYKey) return [];
    const extract = (key: string) =>
      activeDataset.rows
        .map((r) => ({ x: r[resolvedXKey], y: r[key] }))
        .filter((pt): pt is { x: number; y: number } => typeof pt.x === 'number' && typeof pt.y === 'number');

    const colY = activeDataset.columns.find((c) => c.key === resolvedYKey);
    const res = [
      {
        id: 'y1',
        name: colY ? `${colY.label} (${colY.unit})` : 'Y₁',
        points: extract(resolvedYKey),
        color: '#0284c7',
        mode: 'line+markers' as const,
      },
    ];

    if (resolvedY2Key && resolvedY2Key !== resolvedYKey) {
      const colY2 = activeDataset.columns.find((c) => c.key === resolvedY2Key);
      res.push({
        id: 'y2',
        name: colY2 ? `${colY2.label} (${colY2.unit})` : 'Y₂',
        points: extract(resolvedY2Key),
        color: '#d97706',
        mode: 'line+markers' as const,
      });
    }
    return res;
  }, [activeDataset, resolvedXKey, resolvedYKey, resolvedY2Key]);

  const xColObj = activeDataset?.columns.find((c) => c.key === resolvedXKey);
  const yColObj = activeDataset?.columns.find((c) => c.key === resolvedYKey);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Données expérimentales, Import CSV / XLSX et Qualité
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Importez vos fichiers CSV, TSV ou Excel (.xlsx), contrôlez les valeurs manquantes ou doublons, corrigez le tableau et tracez vos courbes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Importer CSV / XLSX</span>
            <input
              type="file"
              accept=".csv,.tsv,.txt,.xlsx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => setPasteMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Coller un tableau</span>
          </button>
          <button
            type="button"
            onClick={handleCreateBlankDataset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tableau vierge</span>
          </button>
          <button
            type="button"
            onClick={handleLoadReferenceSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-600" />
            <span>Jeu exemple (référence)</span>
          </button>
        </div>
      </div>

      {importError && (
        <div role="alert" className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200">
          {importError}
        </div>
      )}

      {/* Paste Tabular Area */}
      {pasteMode && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Coller des mesures depuis Excel / LibreOffice / bloc-notes (séparateur tabulation, point-virgule ou virgule)
          </div>
          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Débit Q (m3/h);Hauteur H (m);Puissance P (kW)\n20;47.5;6.2\n40;44.8;7.9'}
            className="w-full p-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePreviewPaste}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-sky-600 text-white cursor-pointer"
            >
              Analyser et prévisualiser
            </button>
            <button
              type="button"
              onClick={() => setPasteMode(false)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Pre-Import Preview & Sheet Selection */}
      {importPreview && (
        <div className="bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Aperçu avant importation · {importPreview.fileName}
              </h2>
              <p className="text-xs text-slate-500">
                Vérifiez les en-têtes, unités détectées et premières lignes avant de créer le jeu de données.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {importPreview.sheets.length > 1 && (
                <select
                  value={selectedSheetIdx}
                  onChange={(e) => setSelectedSheetIdx(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {importPreview.sheets.map((s, idx) => (
                    <option key={idx} value={idx}>
                      Feuille : {s.sheetName} ({s.rows.length} lignes)
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={previewName}
                onChange={(e) => setPreviewName(e.target.value)}
                placeholder="Nom du jeu de données"
                className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          {(() => {
            const sheet = importPreview.sheets[selectedSheetIdx];
            if (!sheet) return null;
            return (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-60">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      {sheet.headers.map((h, i) => (
                        <th key={i} className="py-2 px-3 font-medium text-slate-700 dark:text-slate-300">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                    {sheet.rows.slice(0, 8).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="py-1.5 px-3 text-slate-600 dark:text-slate-400">
                            {cell === null ? <span className="text-amber-600">∅</span> : String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportPreview(null)}
              className="px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              Confirmer l’importation ({importPreview.sheets[selectedSheetIdx]?.rows.length ?? 0} lignes)
            </button>
          </div>
        </div>
      )}

      {/* Dataset Selector & Main Workbench */}
      {datasets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Aucun jeu de données dans le projet actif.
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Importez un fichier CSV/XLSX d’essais de pompe, de pertuis, de conduite ou de banc hydraulique, ou créez un tableau éditable pour exploiter vos propres mesures.
          </p>
        </div>
      ) : activeDataset && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Dataset List */}
          <aside className="lg:col-span-3 space-y-2.5">
            {datasets.map((ds) => (
              <div
                key={ds.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  ds.id === activeDataset.id
                    ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-400 dark:border-sky-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(ds.id)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="text-[11px] text-slate-500 truncate">
                      {PROVENANCE_LABELS[ds.provenance]}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ds.name}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-slate-500">
                      {ds.rows.length} lignes · {ds.columns.length} col.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDataset(ds.id)}
                    aria-label={`Supprimer ${ds.name}`}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </aside>

          {/* Right Dataset Inspector, Editor, Quality & Chart */}
          <div className="lg:col-span-9 space-y-6">
            {/* Metadata & Actions */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-sky-700 dark:text-sky-400 font-medium">
                    {PROVENANCE_LABELS[activeDataset.provenance]} · {activeDataset.sourceDetail}
                  </div>
                  <input
                    type="text"
                    value={activeDataset.name}
                    onChange={(e) => onSaveDataset({ ...activeDataset, name: e.target.value })}
                    className="text-lg font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-sky-500 focus:outline-none w-full"
                  />
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => exportDatasetToCsv(activeDataset)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportDatasetToXlsx(activeDataset)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>XLSX</span>
                  </button>
                  <button
                    type="button"
                    onClick={openPumpMapping}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                  >
                    <span>Analyser comme pompe</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quality Audit Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex flex-wrap items-center gap-4 font-mono">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{activeDataset.quality.validRows}/{activeDataset.quality.totalRows} lignes complètes</span>
                  </span>
                  <span className={activeDataset.quality.missingCount > 0 ? 'text-amber-600' : 'text-slate-500'}>
                    Manquants : {activeDataset.quality.missingCount}
                  </span>
                  <span className={activeDataset.quality.nonNumericCount > 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                    Erreurs type : {activeDataset.quality.nonNumericCount}
                  </span>
                  <span className={activeDataset.quality.duplicateRowIndices.length > 0 ? 'text-amber-600' : 'text-slate-500'}>
                    Doublons : {activeDataset.quality.duplicateRowIndices.length}
                  </span>
                </div>

                {activeDataset.quality.duplicateRowIndices.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRemoveDuplicates}
                    className="px-2.5 py-1 text-xs font-medium rounded border border-amber-300 text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                  >
                    Supprimer les doublons
                  </button>
                )}
              </div>

              {activeDataset.quality.issues.length > 0 && (
                <div className="max-h-28 overflow-y-auto text-xs space-y-1 p-2.5 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200">
                  {activeDataset.quality.issues.slice(0, 12).map((iss, idx) => (
                    <div key={idx} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{iss.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Pump Column Mapping Drawer */}
              {showPumpMapper && (
                <div className="p-4 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30 space-y-3 text-xs">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Correspondance des colonnes vers le module Pompes & Machines hydrauliques
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { label: 'Débit $Q$ *', val: mapQ, set: setMapQ },
                      { label: 'Hauteur $H$ *', val: mapH, set: setMapH },
                      { label: 'Puissance $P_{\\text{abs}}$', val: mapP, set: setMapP },
                      { label: 'Rendement $\\eta$ (%)', val: mapEta, set: setMapEta },
                      { label: '$\\mathrm{NPSH}_r$ (m)', val: mapNpshr, set: setMapNpshr },
                    ].map((field) => (
                      <div key={field.label}>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          <MathText text={field.label} />
                        </label>
                        <select
                          value={field.val}
                          onChange={(e) => field.set(e.target.value)}
                          className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="">-- Aucune --</option>
                          {activeDataset.columns.map((c) => (
                            <option key={c.key} value={c.key}>
                              {c.label} ({c.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPumpMapper(false)}
                      className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={!mapQ || !mapH}
                      onClick={handleSendToPumpModule}
                      className="px-3.5 py-1.5 rounded bg-sky-600 text-white font-medium disabled:opacity-50 cursor-pointer"
                    >
                      Créer l’étude pompe
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Column Schema & Editable Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tableau éditable et typage des unités
                </h2>
                <button
                  type="button"
                  onClick={handleAddRow}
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
                      {activeDataset.columns.map((col) => (
                        <th key={col.key} className="p-2 min-w-[140px]">
                          <input
                            type="text"
                            value={col.label}
                            onChange={(e) => handleUpdateColumn(col.key, { label: e.target.value })}
                            className="w-full font-semibold text-slate-800 dark:text-slate-200 bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-sky-500 focus:outline-none pb-0.5"
                          />
                          <div className="flex gap-1 mt-1">
                            <select
                              value={col.quantity || ''}
                              onChange={(e) => {
                                const q = (e.target.value || undefined) as QuantityType | undefined;
                                handleUpdateColumn(col.key, {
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
                              onChange={(e) => handleUpdateColumn(col.key, { unit: e.target.value })}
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
                    {activeDataset.rows.map((row, rIdx) => {
                      const isDup = activeDataset.quality.duplicateRowIndices.includes(rIdx);
                      return (
                        <tr key={rIdx} className={isDup ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''}>
                          <td className="py-1.5 px-2 text-slate-400">{rIdx + 1}</td>
                          {activeDataset.columns.map((col) => {
                            const val = row[col.key];
                            const hasTypeErr = col.dataType === 'number' && typeof val === 'string';
                            return (
                              <td key={col.key} className="p-1">
                                <input
                                  type="text"
                                  value={val === null || val === undefined ? '' : String(val)}
                                  onChange={(e) => updateCell(rIdx, col.key, e.target.value)}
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
                              onClick={() => handleDeleteRow(rIdx)}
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

            {/* Interactive Data-Driven Plotter */}
            {numericColumns.length >= 2 && (
              <div className="space-y-3">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-end gap-4 text-xs">
                  <div>
                    <label className="block text-slate-500 mb-1">Variable axe X</label>
                    <select
                      value={resolvedXKey}
                      onChange={(e) => setXColKey(e.target.value)}
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      {numericColumns.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label} ({c.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Série Y₁</label>
                    <select
                      value={resolvedYKey}
                      onChange={(e) => setYColKey(e.target.value)}
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      {numericColumns.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label} ({c.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Série Y₂ (comparaison optionnelle)</label>
                    <select
                      value={resolvedY2Key}
                      onChange={(e) => setYCol2Key(e.target.value)}
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="">-- Aucune --</option>
                      {numericColumns.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label} ({c.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <ScientificChart
                  title={`Analyse graphique : ${activeDataset.name}`}
                  subtitle="Courbe générée exclusivement à partir des données saisies ou importées."
                  xLabel={xColObj?.label || 'X'}
                  xUnit={xColObj?.unit}
                  yLabel={yColObj?.label || 'Y'}
                  yUnit={yColObj?.unit}
                  series={chartSeries}
                  useFrenchComma={settings.useFrenchComma}
                  exportFilePrefix={activeDataset.name.replace(/[^a-z0-9_-]/gi, '_').toLowerCase()}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
