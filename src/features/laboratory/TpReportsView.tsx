import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Beaker, Download, FileDown, FileJson, FileSpreadsheet, Plus, Printer, Save, Trash2 } from 'lucide-react';
import { PumpStudyRecord } from '../../core/models';
import { simulateCentrifugalLive } from '../../physics/machines/pumps';
import { formatScientific } from '../../physics/units/units';
import { exportReportToPdf } from '../../services/export/pdfReport';
import {
  createEmptyTpReport,
  FluidLabSettings,
  TpReportRecord,
  TpTrialRow,
} from '../../services/storage/localStore';
import { TpExperimentalSection } from './TpExperimentalSection';
import { TpMachineBomSection } from './TpMachineBomSection';
import { TpPumpReportSection } from './TpPumpReportSection';
import {
  buildExampleTpReport,
  buildPumpTechnicalReport,
  computeTheoreticalTpValue,
  exportReportCsv,
  exportReportJson,
  exportReportXlsx,
} from './tpReportHelpers';

export { buildPumpTechnicalReport, createEmptyTpReport };

interface TpReportsViewProps {
  reports: TpReportRecord[];
  seededDraft: TpReportRecord | null;
  onClearSeededDraft: () => void;
  seededPumpStudy: PumpStudyRecord | null;
  onClearSeededPumpStudy: () => void;
  settings: FluidLabSettings;
  onSaveReport: (report: TpReportRecord) => void;
  onDeleteReport: (id: string) => void;
}

export function TpReportsView({
  reports,
  seededDraft,
  onClearSeededDraft,
  seededPumpStudy,
  onClearSeededPumpStudy,
  settings,
  onSaveReport,
  onDeleteReport,
}: TpReportsViewProps) {
  const [draft, setDraft] = useState<TpReportRecord>(() =>
    seededPumpStudy
      ? buildPumpTechnicalReport(
          seededPumpStudy,
          settings,
          simulateCentrifugalLive(seededPumpStudy, settings.gravity).effective
        )
      : seededDraft || (reports[0] ? reports[0] : createEmptyTpReport(settings))
  );
  const [paramInput, setParamInput] = useState('0.5');
  const [measuredInput, setMeasuredInput] = useState('0.21');
  const [uncertaintyInput, setUncertaintyInput] = useState('0.02');
  const [trialError, setTrialError] = useState<string | null>(null);
  const [isExampleLoaded, setIsExampleLoaded] = useState(false);
  const tpChartCaptureRef = useRef<(() => string | null) | null>(null);
  const pumpChartCaptureRef = useRef<(() => string | null) | null>(null);

  useEffect(() => {
    if (seededDraft) {
      setDraft(seededDraft);
      setIsExampleLoaded(false);
      onClearSeededDraft();
    }
  }, [seededDraft, onClearSeededDraft]);

  useEffect(() => {
    if (seededPumpStudy) {
      const sim = simulateCentrifugalLive(seededPumpStudy, settings.gravity);
      setDraft(buildPumpTechnicalReport(seededPumpStudy, settings, sim.effective));
      setIsExampleLoaded(false);
      onClearSeededPumpStudy();
    }
  }, [seededPumpStudy, settings, onClearSeededPumpStudy]);

  const fmt = (val: number) =>
    formatScientific(val, settings.decimals, settings.useFrenchComma);

  const handleLoadExampleDataset = () => {
    setDraft(buildExampleTpReport(settings));
    setIsExampleLoaded(true);
    setTrialError(null);
  };

  const handleAddTrial = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(paramInput.replace(',', '.'));
    const m = Number(measuredInput.replace(',', '.'));
    const u = Number(uncertaintyInput.replace(',', '.'));

    if (!Number.isFinite(p) || !Number.isFinite(m) || !Number.isFinite(u) || u < 0) {
      setTrialError('Veuillez saisir des valeurs numériques valides (incertitude ≥ 0).');
      return;
    }

    const theo = computeTheoreticalTpValue(p, draft, settings.gravity);
    if (theo === null || !Number.isFinite(theo)) {
      setTrialError('Impossible de calculer la référence théorique avec ces paramètres.');
      return;
    }

    const relErr = theo === 0 ? 0 : ((m - theo) / theo) * 100;
    const newRow: TpTrialRow = {
      id: `row_${Date.now()}`,
      parameterLabel:
        draft.experimentType === 'pipe_flow'
          ? 'Débit Q'
          : draft.experimentType === 'hydrostatics'
            ? 'Profondeur h'
            : 'Dépression Δp',
      parameterValue: p,
      measuredValue: m,
      uncertaintyValue: u,
      theoreticalValue: theo,
      relativeErrorPercent: relErr,
    };

    setTrialError(null);
    setIsExampleLoaded(false);
    setDraft((prev) => ({
      ...prev,
      trials: [...prev.trials, newRow].sort((a, b) => a.parameterValue - b.parameterValue),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleExperimentTypeChange = (type: TpReportRecord['experimentType']) => {
    if (type === 'pump' || type === 'turbine' || type === 'compressor') return;
    setIsExampleLoaded(false);
    if (type === 'pipe_flow') {
      setDraft((d) => ({
        ...d,
        reportKind: 'experimental_tp',
        experimentType: type,
        parameterUnit: 'L/s',
        measuredLabel: 'Perte de charge ΔH',
        measuredUnit: 'm',
        trials: [],
        pumpSnapshot: undefined,
      }));
    } else if (type === 'hydrostatics') {
      setDraft((d) => ({
        ...d,
        reportKind: 'experimental_tp',
        experimentType: type,
        parameterUnit: 'm',
        measuredLabel: 'Pression totale p',
        measuredUnit: 'kPa',
        trials: [],
        pumpSnapshot: undefined,
      }));
    } else {
      setDraft((d) => ({
        ...d,
        reportKind: 'experimental_tp',
        experimentType: type,
        parameterUnit: 'kPa',
        measuredLabel: 'Débit mesuré Q',
        measuredUnit: 'L/s',
        trials: [],
        pumpSnapshot: undefined,
      }));
    }
  };

  const hasExportableRows =
    draft.trials.length > 0 || Boolean(draft.pumpSnapshot && draft.pumpSnapshot.curveRows.length > 0);

  const tpChartSeries = useMemo(() => {
    if (draft.trials.length === 0) return [];
    return [
      {
        id: 'tp_theo',
        name: 'Modèle théorique SI',
        color: '#0284c7',
        mode: 'line' as const,
        points: draft.trials.map((t) => ({ x: t.parameterValue, y: t.theoreticalValue })),
      },
      {
        id: 'tp_meas',
        name: 'Mesures expérimentales',
        color: '#dc2626',
        mode: 'scatter' as const,
        points: draft.trials.map((t) => ({ x: t.parameterValue, y: t.measuredValue })),
      },
    ];
  }, [draft.trials]);

  const pumpChartSeries = useMemo(() => {
    if (!draft.pumpSnapshot) return [];
    const rows = draft.pumpSnapshot.curveRows;
    const series: Array<{
      id: string;
      name: string;
      color: string;
      mode: 'line' | 'scatter' | 'line+markers';
      points: Array<{ x: number; y: number }>;
    }> = [
      {
        id: 'rep_pump_h',
        name: 'H_pompe(Q)',
        color: '#0284c7',
        mode: 'line',
        points: rows.map((r) => ({ x: r.q, y: r.hM })),
      },
      {
        id: 'rep_net_h',
        name: 'H_réseau(Q)',
        color: '#d97706',
        mode: 'line',
        points: rows.map((r) => ({ x: r.q, y: r.hNetM })),
      },
    ];
    if (draft.pumpSnapshot.operatingPoint) {
      series.push({
        id: 'rep_op',
        name: 'Point de fonctionnement',
        color: '#dc2626',
        mode: 'scatter',
        points: [
          {
            x: draft.pumpSnapshot.operatingPoint.qDisplay,
            y: draft.pumpSnapshot.operatingPoint.hM,
          },
        ],
      });
    }
    return series;
  }, [draft.pumpSnapshot]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Rapports techniques et comptes rendus d’ingénierie
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Rédigez des rapports complets avec données, méthode, hypothèses, graphiques vectoriels et références ; exportez en PDF, CSV, XLSX ou JSON.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(createEmptyTpReport(settings));
              setIsExampleLoaded(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau rapport</span>
          </button>
          <button
            type="button"
            onClick={handleLoadExampleDataset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Beaker className="w-3.5 h-3.5 text-sky-600" />
            <span>Exemple TP</span>
          </button>
          <button
            type="button"
            onClick={() => onSaveReport({ ...draft, updatedAt: new Date().toISOString() })}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Enregistrer</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportCsv(draft)}
            disabled={!hasExportableRows}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void exportReportXlsx(draft)}
            disabled={!hasExportableRows}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>XLSX</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportJson(draft)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const chartImg =
                draft.experimentType === 'pump'
                  ? pumpChartCaptureRef.current?.() ?? null
                  : tpChartCaptureRef.current?.() ?? null;
              exportReportToPdf(draft, settings, chartImg);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>PDF (hors ligne)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimer</span>
          </button>
        </div>
      </div>

      {isExampleLoaded && (
        <div className="no-print px-4 py-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
          Jeu de données d’exemple chargé à des fins de démonstration — remplacez ces lignes par vos propres relevés pour un rapport d’étude réel.
        </div>
      )}

      {reports.length > 0 && (
        <div className="no-print flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
          <span className="text-xs font-medium text-slate-500 px-2">Rapports sauvegardés :</span>
          {reports.map((rep) => (
            <div key={rep.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDraft(rep);
                  setIsExampleLoaded(false);
                }}
                className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                  draft.id === rep.id
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 text-sky-700 dark:text-sky-300 font-medium'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {rep.title}
              </button>
              <button
                type="button"
                aria-label={`Supprimer ${rep.title}`}
                onClick={() => onDeleteReport(rep.id)}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-8 print-container">
        {(settings.pdfBranding?.logoDataUrl || settings.pdfBranding?.organizationName?.trim()) && (
          <div
            className={`flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 ${
              settings.pdfBranding?.logoPosition === 'right' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            {settings.pdfBranding?.logoDataUrl ? (
              <img
                src={settings.pdfBranding.logoDataUrl}
                alt="Logo de l’organisation"
                className="h-12 w-auto max-w-[160px] object-contain"
              />
            ) : (
              <div className="text-xs font-mono font-bold text-sky-700 dark:text-sky-400">FLUIDLAB</div>
            )}
            <div className={settings.pdfBranding?.logoPosition === 'right' ? 'text-left' : 'text-right'}>
              <div className="text-xs font-bold text-sky-700 dark:text-sky-400">
                {settings.pdfBranding?.organizationName?.trim() || 'FLUIDLAB — Rapport technique'}
              </div>
              {settings.pdfBranding?.subtitle?.trim() && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {settings.pdfBranding.subtitle.trim()}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="md:col-span-2">
            <label htmlFor="tp-report-title" className="no-print block text-xs font-medium text-slate-500 mb-1">
              Titre du rapport technique
            </label>
            <input
              id="tp-report-title"
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full text-xl font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-sky-500 focus:outline-none"
            />
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
              <span>Fluide : {draft.fluidName}</span>
              <span>Modèle : {draft.experimentType === 'pump' ? 'Analyse hydraulique pompe' : draft.experimentType}</span>
              {!settings.pdfBranding?.logoDataUrl && (
                <span className="no-print text-slate-400">En-tête PDF personnalisable dans Paramètres</span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="tp-report-author" className="block text-slate-500 mb-1">Auteur</label>
              <input
                id="tp-report-author"
                type="text"
                value={draft.author}
                onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="tp-report-date" className="block text-slate-500 mb-1">Date</label>
              <input
                id="tp-report-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div>
            <label htmlFor="tp-report-objective" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              1. Objectif et contexte de l’étude
            </label>
            <textarea
              id="tp-report-objective"
              rows={4}
              value={draft.objective}
              onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <label htmlFor="tp-report-protocol" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              2. Provenance des données & Protocole
            </label>
            <textarea
              id="tp-report-protocol"
              rows={4}
              value={draft.protocol}
              onChange={(e) => setDraft({ ...draft, protocol: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <label htmlFor="tp-report-hypotheses" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              3. Hypothèses & Méthode de calcul
            </label>
            <textarea
              id="tp-report-hypotheses"
              rows={4}
              value={`${draft.hypotheses}${draft.methodDescription ? `\n${draft.methodDescription}` : ''}`}
              onChange={(e) => setDraft({ ...draft, hypotheses: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
          </div>
        </section>

        {draft.experimentType === 'pump' && draft.pumpSnapshot ? (
          <TpPumpReportSection
            snapshot={draft.pumpSnapshot}
            pumpChartSeries={pumpChartSeries}
            pumpChartCaptureRef={pumpChartCaptureRef}
            fmt={fmt}
          />
        ) : draft.experimentType === 'turbine' || draft.experimentType === 'compressor' ? null : (
          <TpExperimentalSection
            draft={draft}
            paramInput={paramInput}
            measuredInput={measuredInput}
            uncertaintyInput={uncertaintyInput}
            trialError={trialError}
            tpChartSeries={tpChartSeries}
            tpChartCaptureRef={tpChartCaptureRef}
            fmt={fmt}
            onParamInputChange={setParamInput}
            onMeasuredInputChange={setMeasuredInput}
            onUncertaintyInputChange={setUncertaintyInput}
            onExperimentTypeChange={handleExperimentTypeChange}
            onUpdateDraft={(updater) => setDraft(updater)}
            onAddTrial={handleAddTrial}
          />
        )}

        <TpMachineBomSection
          machineSnapshot={draft.machineSnapshot}
          onUpdateMachineSnapshot={(next) =>
            setDraft((prev) => ({
              ...prev,
              machineSnapshot: next,
              updatedAt: new Date().toISOString(),
            }))
          }
        />

        <section className="space-y-2">
          <label htmlFor="tp-report-comments" className="block text-sm font-semibold text-slate-900 dark:text-white">
            5. Interprétation physique, limites et commentaires
          </label>
          {draft.limitsAndWarnings && (
            <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
              <strong>Limites / Avertissements :</strong> {draft.limitsAndWarnings}
            </div>
          )}
          <textarea
            id="tp-report-comments"
            rows={4}
            value={draft.comments}
            onChange={(e) => setDraft({ ...draft, comments: e.target.value })}
            placeholder="Analysez l’origine des écarts, la marge de sécurité hydraulique et les conclusions d’ingénierie..."
            className="w-full p-3 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </section>

        {draft.bibliographyRefs && draft.bibliographyRefs.length > 0 && (
          <section className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
              6. Références bibliographiques et normatives
            </div>
            <ul className="list-none pl-0 space-y-1">
              {draft.bibliographyRefs.map((ref, idx) => (
                <li key={idx}>{ref}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
