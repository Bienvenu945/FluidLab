import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  DatasetColumn,
  MeasurementDataset,
  PROVENANCE_LABELS,
  PumpStudyRecord,
} from '../../core/models';
import {
  ImportPreviewResult,
  analyzeDatasetQuality,
  buildDatasetFromSheet,
  extractPumpPointsFromDataset,
  parseDelimitedText,
  parseUploadedTabularFile,
} from '../../services/data/tabularImport';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { DatasetImportPanel } from './DatasetImportPanel';
import { DatasetInspectorCard } from './DatasetInspectorCard';
import { DatasetTablePanel } from './DatasetTablePanel';

interface DatasetsViewProps {
  datasets: MeasurementDataset[];
  settings: FluidLabSettings;
  onSaveDataset: (dataset: MeasurementDataset) => void;
  onDeleteDataset: (id: string) => void;
  onCreatePumpFromDataset: (study: PumpStudyRecord) => void;
}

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
      <DatasetImportPanel
        importError={importError}
        pasteMode={pasteMode}
        onTogglePasteMode={() => setPasteMode((v) => !v)}
        pasteText={pasteText}
        onChangePasteText={setPasteText}
        onPreviewPaste={handlePreviewPaste}
        onCancelPaste={() => setPasteMode(false)}
        importPreview={importPreview}
        selectedSheetIdx={selectedSheetIdx}
        onChangeSelectedSheetIdx={setSelectedSheetIdx}
        previewName={previewName}
        onChangePreviewName={setPreviewName}
        onConfirmImport={handleConfirmImport}
        onCancelImportPreview={() => setImportPreview(null)}
        onFileChange={handleFileChange}
        onCreateBlankDataset={handleCreateBlankDataset}
        onLoadReferenceSample={handleLoadReferenceSample}
      />

      {/* Dataset Selector & Main Workbench */}
      {datasets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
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
                    <div className="text-xs text-slate-500 truncate">
                      {PROVENANCE_LABELS[ds.provenance]}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ds.name}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-mono text-slate-500">
                      <span>{ds.rows.length} lignes</span>
                      <span>{ds.columns.length} col.</span>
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
            <DatasetInspectorCard
              dataset={activeDataset}
              onSaveDataset={onSaveDataset}
              onRemoveDuplicates={handleRemoveDuplicates}
              onOpenPumpMapping={openPumpMapping}
              showPumpMapper={showPumpMapper}
              onCancelPumpMapping={() => setShowPumpMapper(false)}
              mapQ={mapQ}
              onChangeMapQ={setMapQ}
              mapH={mapH}
              onChangeMapH={setMapH}
              mapP={mapP}
              onChangeMapP={setMapP}
              mapEta={mapEta}
              onChangeMapEta={setMapEta}
              mapNpshr={mapNpshr}
              onChangeMapNpshr={setMapNpshr}
              onSendToPumpModule={handleSendToPumpModule}
            />

            <DatasetTablePanel
              dataset={activeDataset}
              onAddRow={handleAddRow}
              onDeleteRow={handleDeleteRow}
              onUpdateCell={updateCell}
              onUpdateColumn={handleUpdateColumn}
            />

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
