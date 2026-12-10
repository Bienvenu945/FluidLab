import { AlertTriangle, CheckCircle2, ChevronRight, Download } from 'lucide-react';
import { MeasurementDataset, PROVENANCE_LABELS } from '../../core/models';
import { exportDatasetToCsv, exportDatasetToXlsx } from '../../services/data/tabularImport';
import { MathText } from '../../components/scientific/MathFormula';

interface DatasetInspectorCardProps {
  dataset: MeasurementDataset;
  onSaveDataset: (dataset: MeasurementDataset) => void;
  onRemoveDuplicates: () => void;
  onOpenPumpMapping: () => void;
  showPumpMapper: boolean;
  onCancelPumpMapping: () => void;
  mapQ: string;
  onChangeMapQ: (v: string) => void;
  mapH: string;
  onChangeMapH: (v: string) => void;
  mapP: string;
  onChangeMapP: (v: string) => void;
  mapEta: string;
  onChangeMapEta: (v: string) => void;
  mapNpshr: string;
  onChangeMapNpshr: (v: string) => void;
  onSendToPumpModule: () => void;
}

export function DatasetInspectorCard({
  dataset,
  onSaveDataset,
  onRemoveDuplicates,
  onOpenPumpMapping,
  showPumpMapper,
  onCancelPumpMapping,
  mapQ,
  onChangeMapQ,
  mapH,
  onChangeMapH,
  mapP,
  onChangeMapP,
  mapEta,
  onChangeMapEta,
  mapNpshr,
  onChangeMapNpshr,
  onSendToPumpModule,
}: DatasetInspectorCardProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-sky-700 dark:text-sky-400 font-medium">
            {PROVENANCE_LABELS[dataset.provenance]} — {dataset.sourceDetail}
          </div>
          <input
            type="text"
            value={dataset.name}
            onChange={(e) => onSaveDataset({ ...dataset, name: e.target.value })}
            className="text-lg font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-sky-500 focus:outline-none w-full"
          />
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportDatasetToCsv(dataset)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void exportDatasetToXlsx(dataset)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>XLSX</span>
          </button>
          <button
            type="button"
            onClick={onOpenPumpMapping}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
          >
            <span>Analyser comme pompe</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quality Audit Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-4 font-mono">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {dataset.quality.validRows}/{dataset.quality.totalRows} lignes complètes
            </span>
          </span>
          <span className={dataset.quality.missingCount > 0 ? 'text-amber-600' : 'text-slate-500'}>
            Manquants : {dataset.quality.missingCount}
          </span>
          <span className={dataset.quality.nonNumericCount > 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
            Erreurs type : {dataset.quality.nonNumericCount}
          </span>
          <span
            className={
              dataset.quality.duplicateRowIndices.length > 0 ? 'text-amber-600' : 'text-slate-500'
            }
          >
            Doublons : {dataset.quality.duplicateRowIndices.length}
          </span>
        </div>

        {dataset.quality.duplicateRowIndices.length > 0 && (
          <button
            type="button"
            onClick={onRemoveDuplicates}
            className="px-2.5 py-1 text-xs font-medium rounded border border-amber-300 text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
          >
            Supprimer les doublons
          </button>
        )}
      </div>

      {dataset.quality.issues.length > 0 && (
        <div className="max-h-28 overflow-y-auto text-xs space-y-1 p-2.5 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200">
          {dataset.quality.issues.slice(0, 12).map((iss, idx) => (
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
              { label: 'Débit $Q$ *', val: mapQ, set: onChangeMapQ },
              { label: 'Hauteur $H$ *', val: mapH, set: onChangeMapH },
              { label: 'Puissance $P_{\\text{abs}}$', val: mapP, set: onChangeMapP },
              { label: 'Rendement $\\eta$ (%)', val: mapEta, set: onChangeMapEta },
              { label: '$\\mathrm{NPSH}_r$ (m)', val: mapNpshr, set: onChangeMapNpshr },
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
                  {dataset.columns.map((c) => (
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
              onClick={onCancelPumpMapping}
              className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!mapQ || !mapH}
              onClick={onSendToPumpModule}
              className="px-3.5 py-1.5 rounded bg-sky-600 text-white font-medium disabled:opacity-50 cursor-pointer"
            >
              Créer l’étude pompe
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
