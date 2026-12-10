import React from 'react';
import { ClipboardPaste, FileSpreadsheet, Plus, Upload } from 'lucide-react';
import { ImportPreviewResult } from '../../services/data/tabularImport';

interface DatasetImportPanelProps {
  importError: string | null;
  pasteMode: boolean;
  onTogglePasteMode: () => void;
  pasteText: string;
  onChangePasteText: (val: string) => void;
  onPreviewPaste: () => void;
  onCancelPaste: () => void;
  importPreview: ImportPreviewResult | null;
  selectedSheetIdx: number;
  onChangeSelectedSheetIdx: (idx: number) => void;
  previewName: string;
  onChangePreviewName: (name: string) => void;
  onConfirmImport: () => void;
  onCancelImportPreview: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCreateBlankDataset: () => void;
  onLoadReferenceSample: () => void;
}

export function DatasetImportPanel({
  importError,
  pasteMode,
  onTogglePasteMode,
  pasteText,
  onChangePasteText,
  onPreviewPaste,
  onCancelPaste,
  importPreview,
  selectedSheetIdx,
  onChangeSelectedSheetIdx,
  previewName,
  onChangePreviewName,
  onConfirmImport,
  onCancelImportPreview,
  onFileChange,
  onCreateBlankDataset,
  onLoadReferenceSample,
}: DatasetImportPanelProps) {
  return (
    <>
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
              onChange={onFileChange}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onTogglePasteMode}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Coller un tableau</span>
          </button>
          <button
            type="button"
            onClick={onCreateBlankDataset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tableau vierge</span>
          </button>
          <button
            type="button"
            onClick={onLoadReferenceSample}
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

      {pasteMode && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Coller des mesures depuis Excel / LibreOffice / bloc-notes (séparateur tabulation, point-virgule ou virgule)
          </div>
          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => onChangePasteText(e.target.value)}
            placeholder={'Débit Q (m3/h);Hauteur H (m);Puissance P (kW)\n20;47.5;6.2\n40;44.8;7.9'}
            className="w-full p-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onPreviewPaste}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-sky-600 text-white cursor-pointer"
            >
              Analyser et prévisualiser
            </button>
            <button
              type="button"
              onClick={onCancelPaste}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {importPreview && (
        <div className="bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Aperçu avant importation — {importPreview.fileName}
              </h2>
              <p className="text-xs text-slate-500">
                Vérifiez les en-têtes, unités détectées et premières lignes avant de créer le jeu de données.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {importPreview.sheets.length > 1 && (
                <select
                  value={selectedSheetIdx}
                  onChange={(e) => onChangeSelectedSheetIdx(Number(e.target.value))}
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
                onChange={(e) => onChangePreviewName(e.target.value)}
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
              onClick={onCancelImportPreview}
              className="px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={onConfirmImport}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              Confirmer l’importation ({importPreview.sheets[selectedSheetIdx]?.rows.length ?? 0} lignes)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
