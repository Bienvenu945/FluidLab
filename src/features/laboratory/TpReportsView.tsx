import { useEffect, useMemo, useRef, useState } from 'react';
import writeXlsxFile from 'write-excel-file/browser';
import { Beaker, Download, FileDown, FileJson, FileSpreadsheet, Plus, Printer, Save, Trash2 } from 'lucide-react';
import { PROVENANCE_LABELS, PumpStudyRecord } from '../../core/models';
import {
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
} from '../../physics/calculations/engine';
import { analyzePumpStudy, computeNetworkHeadM } from '../../physics/calculations/pumps';
import { formatScientific } from '../../physics/units/units';
import { exportReportToPdf } from '../../services/export/pdfReport';
import {
  createEmptyTpReport,
  FluidLabSettings,
  TpPumpReportSnapshot,
  TpReportRecord,
  TpTrialRow,
} from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';

export { createEmptyTpReport };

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

export function buildPumpTechnicalReport(
  study: PumpStudyRecord,
  settings: FluidLabSettings
): TpReportRecord {
  const analysis = analyzePumpStudy(study, settings.gravity);
  const curveRows = analysis.points.map((pt) => ({
    q: pt.qUser,
    hM: pt.hM,
    hNetM:
      computeNetworkHeadM(
        pt.qUser,
        study.qUnit,
        study.network,
        study.fluidDensityKgM3,
        study.fluidViscosityPaS,
        settings.gravity
      ) ?? 0,
    pAbsKw: pt.pAbsKw,
    etaPercent: pt.etaPercent,
    npshrM: pt.npshrM,
  }));

  const opFound =
    analysis.operatingPoint.found &&
    analysis.operatingPoint.qUser !== null &&
    analysis.operatingPoint.hM !== null;

  const snapshot: TpPumpReportSnapshot = {
    pumpName: study.name,
    manufacturer: study.manufacturer || 'Non renseigné',
    modelRef: study.modelRef || 'Non renseigné',
    provenanceLabel: PROVENANCE_LABELS[study.provenance],
    fluidName: study.fluidName,
    fluidDensityKgM3: study.fluidDensityKgM3,
    ratedSpeedRpm: study.ratedSpeedRpm,
    impellerDiameterMm: study.impellerDiameterMm,
    qUnit: study.qUnit,
    operatingPoint: opFound
      ? {
          qDisplay: analysis.operatingPoint.qUser!,
          hM: analysis.operatingPoint.hM!,
          etaPercent: analysis.operatingPoint.etaPercent,
          pAbsKw: analysis.operatingPoint.pAbsKw,
          npshrM: analysis.operatingPoint.npshrM,
          npshaM: analysis.operatingPoint.npshaM,
          cavitationMarginM: analysis.operatingPoint.cavitationMarginM,
        }
      : null,
    warnings: analysis.warnings,
    curveRows,
  };

  return {
    id: `rep_pump_${Date.now()}`,
    title: `Rapport hydraulique pompe — ${study.name}`,
    author: settings.userName || 'Ingénieur FLUIDLAB',
    date: new Date().toISOString().slice(0, 10),
    reportKind: 'pump_engineering',
    experimentType: 'pump',
    fluidName: `${study.fluidName} (ρ = ${study.fluidDensityKgM3} kg/m³)`,
    objective: `Évaluer les courbes caractéristiques H(Q), P(Q), η(Q), déterminer le point de fonctionnement sur le réseau défini (${study.network.mode}) et vérifier la marge de cavitation NPSHa - NPSHr.`,
    protocol: `Source des données pompe : ${PROVENANCE_LABELS[study.provenance]} (${study.sourceNote}). Vitesse nominale : ${study.ratedSpeedRpm ?? 'N/C'} tr/min · Roue : ${study.impellerDiameterMm ?? 'N/C'} mm.`,
    hypotheses: `Écoulement permanent incompressible, propriétés constantes (ρ = ${study.fluidDensityKgM3} kg/m³, μ = ${study.fluidViscosityPaS} Pa·s), g = ${settings.gravity} m/s². Aucune donnée constructeur manquante n’est extrapolée.`,
    methodDescription:
      'Interpolation polynomiale moindres carrés (degré 2 ou 3) sur points saisis et résolution par dichotomie de H_pompe(Q) = H_réseau(Q) (réseau Darcy-Weisbach + Colebrook-White).',
    limitsAndWarnings:
      analysis.warnings.length > 0
        ? analysis.warnings.join(' | ')
        : 'Point de fonctionnement dans la plage couverte par les essais saisis.',
    bibliographyRefs: [
      'ISO 9906:2012 — Pompes rotodynamiques : Essais de fonctionnement hydraulique.',
      'Karassik, I. J. — Pump Handbook (4e éd., Section 2).',
      'Colebrook, C. F. (1939) — Pertes de charge en conduite turbulente.',
    ],
    parameterUnit: study.qUnit,
    measuredLabel: 'Hauteur manométrique H',
    measuredUnit: 'm',
    fixedParams: {
      density: study.fluidDensityKgM3,
      viscosity: study.fluidViscosityPaS,
      diameterMm: study.network.pipeDiameterMm,
      lengthM: study.network.pipeLengthM,
      roughnessMm: study.network.roughnessMm,
      d2Mm: study.impellerDiameterMm || 200,
      cd: 1,
      p0Kpa: study.suction.pAtmKpa,
    },
    trials: [],
    pumpSnapshot: snapshot,
    comments: opFound
      ? `Point de fonctionnement calculé à Q = ${analysis.operatingPoint.qUser!.toFixed(2)} ${study.qUnit} et H = ${analysis.operatingPoint.hM!.toFixed(2)} m.${
          analysis.operatingPoint.cavitationMarginM !== null
            ? ` Marge cavitation (NPSHa - NPSHr) = ${analysis.operatingPoint.cavitationMarginM.toFixed(2)} m.`
            : ''
        }`
      : analysis.operatingPoint.diagnostic,
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) && typeof value === 'string' ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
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
      ? buildPumpTechnicalReport(seededPumpStudy, settings)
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
      setDraft(buildPumpTechnicalReport(seededPumpStudy, settings));
      setIsExampleLoaded(false);
      onClearSeededPumpStudy();
    }
  }, [seededPumpStudy, settings, onClearSeededPumpStudy]);

  const fmt = (val: number) =>
    formatScientific(val, settings.decimals, settings.useFrenchComma);

  const computeTheoretical = (paramVal: number, current: TpReportRecord): number | null => {
    if (current.experimentType === 'pump') return null;
    if (current.experimentType === 'pipe_flow') {
      const res = calculateHeadLoss({
        density: current.fixedParams.density,
        densityUnit: 'kg/m3',
        viscosity: current.fixedParams.viscosity,
        viscosityUnit: 'Pa.s',
        diameter: current.fixedParams.diameterMm,
        diameterUnit: 'mm',
        length: current.fixedParams.lengthM,
        lengthUnit: 'm',
        roughness: current.fixedParams.roughnessMm,
        roughnessUnit: 'mm_r',
        flowRate: paramVal,
        flowRateUnit: 'L/s',
        kSingular: 0,
        gravity: settings.gravity,
      });
      return res.ok ? res.data.primaryResult.value : null;
    }

    if (current.experimentType === 'hydrostatics') {
      const res = calculateHydrostaticPressure({
        p0: current.fixedParams.p0Kpa,
        p0Unit: 'kPa',
        density: current.fixedParams.density,
        densityUnit: 'kg/m3',
        depth: paramVal,
        depthUnit: 'm',
        gravity: settings.gravity,
        outputUnit: 'kPa',
      });
      return res.ok ? res.data.primaryResult.value : null;
    }

    const res = calculateVenturi({
      d1: current.fixedParams.diameterMm,
      d1Unit: 'mm',
      d2: current.fixedParams.d2Mm,
      d2Unit: 'mm',
      deltaP: paramVal,
      deltaPUnit: 'kPa',
      density: current.fixedParams.density,
      densityUnit: 'kg/m3',
      cd: current.fixedParams.cd,
      outputUnit: 'L/s',
    });
    return res.ok ? res.data.primaryResult.value : null;
  };

  const handleLoadExampleDataset = () => {
    const base = createEmptyTpReport(settings);
    const samplePairs = [
      { q: 0.25, m: 0.056, u: 0.008 },
      { q: 0.45, m: 0.162, u: 0.012 },
      { q: 0.65, m: 0.325, u: 0.018 },
      { q: 0.85, m: 0.542, u: 0.025 },
      { q: 1.05, m: 0.810, u: 0.030 },
    ];
    const trials: TpTrialRow[] = samplePairs.map((pt, idx) => {
      const theo = computeTheoretical(pt.q, base) ?? 0;
      const rel = theo === 0 ? 0 : ((pt.m - theo) / theo) * 100;
      return {
        id: `ex_row_${Date.now()}_${idx}`,
        parameterLabel: 'Débit Q',
        parameterValue: pt.q,
        measuredValue: pt.m,
        uncertaintyValue: pt.u,
        theoreticalValue: theo,
        relativeErrorPercent: rel,
      };
    });

    setDraft({
      ...base,
      title: 'Exemple de TP — Pertes de charge (jeu de démonstration)',
      trials,
      comments:
        'Jeu de démonstration : les mesures suivent la tendance quadratique de Darcy-Weisbach.',
    });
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

    const theo = computeTheoretical(p, draft);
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
    if (type === 'pump') return;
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

  const safeBaseName = draft.title.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60).toLowerCase() || 'rapport_fluidlab';

  const handleExportCsv = () => {
    let lines: string[] = [];
    if (draft.experimentType === 'pump' && draft.pumpSnapshot) {
      const p = draft.pumpSnapshot;
      lines = [
        [
          sanitizeCsvCell(`Débit Q (${p.qUnit})`),
          sanitizeCsvCell('H pompe (m)'),
          sanitizeCsvCell('H réseau (m)'),
          sanitizeCsvCell('P abs (kW)'),
          sanitizeCsvCell('Rendement η (%)'),
          sanitizeCsvCell('NPSHr (m)'),
        ].join(';'),
        ...p.curveRows.map((r) =>
          [
            r.q,
            r.hM,
            r.hNetM.toFixed(3),
            r.pAbsKw ?? '',
            r.etaPercent !== null ? r.etaPercent.toFixed(2) : '',
            r.npshrM ?? '',
          ].join(';')
        ),
      ];
    } else {
      lines = [
        [
          sanitizeCsvCell(`Paramètre (${draft.parameterUnit})`),
          sanitizeCsvCell(`Mesure (${draft.measuredUnit})`),
          sanitizeCsvCell(`Incertitude (± ${draft.measuredUnit})`),
          sanitizeCsvCell(`Théorie FLUIDLAB (${draft.measuredUnit})`),
          sanitizeCsvCell('Écart relatif (%)'),
        ].join(';'),
        ...draft.trials.map((t) =>
          [
            t.parameterValue,
            t.measuredValue,
            t.uncertaintyValue,
            t.theoreticalValue.toFixed(4),
            t.relativeErrorPercent.toFixed(2),
          ].join(';')
        ),
      ];
    }

    const csvContent = `\uFEFF${lines.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeBaseName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportXlsx = async () => {
    const sanitizeCell = (v: string | number | null | undefined) => {
      if (v === null || v === undefined) return { value: '' as string, type: String };
      if (typeof v === 'number' && Number.isFinite(v)) return { value: v, type: Number };
      const s = String(v);
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return { value: safe, type: String };
    };

    const sheetData =
      draft.experimentType === 'pump' && draft.pumpSnapshot
        ? [
            [
              { value: `Débit (${draft.pumpSnapshot.qUnit})`, fontWeight: 'bold' as const },
              { value: 'H pompe (m)', fontWeight: 'bold' as const },
              { value: 'H réseau (m)', fontWeight: 'bold' as const },
              { value: 'P abs (kW)', fontWeight: 'bold' as const },
              { value: 'Rendement (%)', fontWeight: 'bold' as const },
              { value: 'NPSHr (m)', fontWeight: 'bold' as const },
            ],
            ...draft.pumpSnapshot.curveRows.map((r) => [
              sanitizeCell(r.q),
              sanitizeCell(r.hM),
              sanitizeCell(Number(r.hNetM.toFixed(3))),
              sanitizeCell(r.pAbsKw),
              sanitizeCell(r.etaPercent !== null ? Number(r.etaPercent.toFixed(2)) : null),
              sanitizeCell(r.npshrM),
            ]),
          ]
        : [
            [
              { value: `Paramètre (${draft.parameterUnit})`, fontWeight: 'bold' as const },
              { value: `Mesure (${draft.measuredUnit})`, fontWeight: 'bold' as const },
              { value: `Incertitude (± ${draft.measuredUnit})`, fontWeight: 'bold' as const },
              { value: `Théorie (${draft.measuredUnit})`, fontWeight: 'bold' as const },
              { value: 'Écart (%)', fontWeight: 'bold' as const },
            ],
            ...draft.trials.map((t) => [
              sanitizeCell(t.parameterValue),
              sanitizeCell(t.measuredValue),
              sanitizeCell(t.uncertaintyValue),
              sanitizeCell(Number(t.theoreticalValue.toFixed(4))),
              sanitizeCell(Number(t.relativeErrorPercent.toFixed(2))),
            ]),
          ];

    await writeXlsxFile(sheetData, {
      sheet: 'Donnees_Rapport',
    }).toFile(`${safeBaseName}.xlsx`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeBaseName}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
            onClick={handleExportCsv}
            disabled={!hasExportableRows}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportXlsx()}
            disabled={!hasExportableRows}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>XLSX</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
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
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {settings.pdfBranding.subtitle.trim()}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="md:col-span-2">
            <label className="no-print block text-xs font-medium text-slate-500 mb-1">
              Titre du rapport technique
            </label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full text-xl font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-sky-500 focus:outline-none"
            />
            <div className="mt-1 text-xs text-slate-500">
              Fluide : {draft.fluidName} · Modèle : {draft.experimentType === 'pump' ? 'Analyse hydraulique pompe' : draft.experimentType}
              {!settings.pdfBranding?.logoDataUrl && (
                <span className="no-print text-slate-400"> · En-tête PDF personnalisable dans Paramètres</span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">Auteur</label>
              <input
                type="text"
                value={draft.author}
                onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Date</label>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        {draft.experimentType !== 'pump' && (
          <section className="no-print space-y-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <MathFormula
                latex={
                  draft.experimentType === 'pipe_flow'
                    ? '\\Delta H = f\\,\\frac{L}{D}\\,\\frac{v^2}{2g}'
                    : draft.experimentType === 'hydrostatics'
                      ? 'p(h) = p_0 + \\rho\\,g\\,h'
                      : 'Q = C_d\\,A_2\\sqrt{\\frac{2\\,\\Delta p}{\\rho\\,(1 - \\beta^4)}}'
                }
                block
                align="left"
                caption="Relation analytique SI de référence"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Modèle théorique de référence
              </label>
              <select
                value={draft.experimentType}
                onChange={(e) => handleExperimentTypeChange(e.target.value as TpReportRecord['experimentType'])}
                className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="pipe_flow">Darcy-Weisbach (ΔH en fonction de Q)</option>
                <option value="hydrostatics">Hydrostatique (p en fonction de h)</option>
                <option value="venturi">Venturimètre (Q en fonction de Δp)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                <MathText text={"Masse volumique $\\rho$ (kg/m³)"} />
              </label>
              <input
                type="number"
                step="0.1"
                value={draft.fixedParams.density}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fixedParams: { ...draft.fixedParams, density: Number(e.target.value) || 998.2 },
                  })
                }
                className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            {draft.experimentType !== 'hydrostatics' && (
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <MathText text={"Diamètre $D_1$ (mm)"} />
                </label>
                <input
                  type="number"
                  value={draft.fixedParams.diameterMm}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      fixedParams: { ...draft.fixedParams, diameterMm: Number(e.target.value) || 25 },
                    })
                  }
                  className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            )}
            {draft.experimentType === 'pipe_flow' && (
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <MathText text={"Longueur $L$ (m)"} />
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={draft.fixedParams.lengthM}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      fixedParams: { ...draft.fixedParams, lengthM: Number(e.target.value) || 2 },
                    })
                  }
                  className="w-full px-2.5 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            )}
            </div>
          </section>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div>
            <h2 className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              1. Objectif et contexte de l’étude
            </h2>
            <textarea
              rows={4}
              value={draft.objective}
              onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <h2 className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              2. Provenance des données & Protocole
            </h2>
            <textarea
              rows={4}
              value={draft.protocol}
              onChange={(e) => setDraft({ ...draft, protocol: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <h2 className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              3. Hypothèses & Méthode de calcul
            </h2>
            <textarea
              rows={4}
              value={`${draft.hypotheses}${draft.methodDescription ? `\n${draft.methodDescription}` : ''}`}
              onChange={(e) => setDraft({ ...draft, hypotheses: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
          </div>
        </section>

        {/* PUMP TECHNICAL REPORT VIEW */}
        {draft.experimentType === 'pump' && draft.pumpSnapshot && (
          <section className="space-y-6">
            <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/40 dark:bg-sky-950/20">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                4. Synthèse de fonctionnement hydraulique — {draft.pumpSnapshot.pumpName}
              </h2>
              <div className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                Source : {draft.pumpSnapshot.provenanceLabel} · Constructeur : {draft.pumpSnapshot.manufacturer} ({draft.pumpSnapshot.modelRef})
              </div>
              <div className="mb-3 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <MathFormula
                  latex="H_{\text{pompe}}(Q) = H_{\text{réseau}}(Q), \qquad \mathrm{NPSH}_a \ge \mathrm{NPSH}_r + 0{,}5\text{ m}"
                  block
                  align="left"
                />
              </div>
              {draft.pumpSnapshot.operatingPoint ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-sans text-slate-500">Débit fonctionnement</div>
                    <div className="font-bold text-sky-700 dark:text-sky-400">
                      {fmt(draft.pumpSnapshot.operatingPoint.qDisplay)} {draft.pumpSnapshot.qUnit}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-sans text-slate-500"><MathText text={"Hauteur $H_f$"} /></div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {fmt(draft.pumpSnapshot.operatingPoint.hM)} m
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-sans text-slate-500">Rendement / Puissance</div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {draft.pumpSnapshot.operatingPoint.etaPercent !== null
                        ? `${fmt(draft.pumpSnapshot.operatingPoint.etaPercent)} %`
                        : 'N/C'}{' '}
                      / {draft.pumpSnapshot.operatingPoint.pAbsKw !== null ? `${fmt(draft.pumpSnapshot.operatingPoint.pAbsKw)} kW` : 'N/C'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-sans text-slate-500"><MathText text={"Marge $\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$"} /></div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {draft.pumpSnapshot.operatingPoint.cavitationMarginM !== null
                        ? `${fmt(draft.pumpSnapshot.operatingPoint.cavitationMarginM)} m`
                        : 'Non évaluée'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-amber-700 dark:text-amber-300">
                  Aucune intersection trouvée entre la courbe de pompe et la courbe du réseau.
                </div>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="py-2 px-3"><MathText text={`$Q$ (${draft.pumpSnapshot.qUnit})`} /></th>
                    <th className="py-2 px-3"><MathText text={"$H_{\\text{pompe}}$ (m)"} /></th>
                    <th className="py-2 px-3"><MathText text={"$H_{\\text{réseau}}$ (m)"} /></th>
                    <th className="py-2 px-3"><MathText text={"$P_{\\text{abs}}$ (kW)"} /></th>
                    <th className="py-2 px-3"><MathText text={"$\\eta$ (%)"} /></th>
                    <th className="py-2 px-3"><MathText text={"$\\mathrm{NPSH}_r$ (m)"} /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                  {draft.pumpSnapshot.curveRows.map((r, i) => (
                    <tr key={i}>
                      <td className="py-2 px-3">{fmt(r.q)}</td>
                      <td className="py-2 px-3">{fmt(r.hM)}</td>
                      <td className="py-2 px-3 text-amber-700 dark:text-amber-400">{fmt(r.hNetM)}</td>
                      <td className="py-2 px-3">{r.pAbsKw !== null ? fmt(r.pAbsKw) : '—'}</td>
                      <td className="py-2 px-3">{r.etaPercent !== null ? fmt(r.etaPercent) : '—'}</td>
                      <td className="py-2 px-3">{r.npshrM !== null ? fmt(r.npshrM) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pumpChartSeries.length > 0 && (
              <ScientificChart
                title="Courbes Pompe H(Q) et Réseau H_res(Q)"
                xLabel={`Débit Q (${draft.pumpSnapshot.qUnit})`}
                yLabel="Hauteur manométrique H (m)"
                xUnit={draft.pumpSnapshot.qUnit}
                yUnit="m"
                exportFilePrefix="rapport_pompe_courbe"
                captureRef={pumpChartCaptureRef}
                series={pumpChartSeries}
              />
            )}
          </section>
        )}

        {/* EXPERIMENTAL TP SECTION */}
        {draft.experimentType !== 'pump' && (
          <>
            <section className="no-print p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
              <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Ajouter une mesure expérimentale
              </h2>
              <form onSubmit={handleAddTrial} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Paramètre ({draft.parameterUnit})
                  </label>
                  <input
                    type="text"
                    value={paramInput}
                    onChange={(e) => setParamInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    {draft.measuredLabel} mesurée ({draft.measuredUnit})
                  </label>
                  <input
                    type="text"
                    value={measuredInput}
                    onChange={(e) => setMeasuredInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Incertitude (± {draft.measuredUnit})
                  </label>
                  <input
                    type="text"
                    value={uncertaintyInput}
                    onChange={(e) => setUncertaintyInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                >
                  Ajouter la ligne
                </button>
              </form>
              {trialError && <p className="text-xs text-rose-600">{trialError}</p>}
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                4. Tableau comparatif : Mesures expérimentales vs Modèle théorique SI
              </h2>

              {draft.trials.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-500">
                  Aucune mesure saisie pour ce rapport. Ajoutez des points ci-dessus ou chargez l’exemple TP.
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <tr>
                          <th className="py-2 px-3">Paramètre ({draft.parameterUnit})</th>
                          <th className="py-2 px-3">Mesure ({draft.measuredUnit})</th>
                          <th className="py-2 px-3">Théorie ({draft.measuredUnit})</th>
                          <th className="py-2 px-3">Écart (%)</th>
                          <th className="no-print py-2 px-2"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                        {draft.trials.map((row) => (
                          <tr key={row.id}>
                            <td className="py-2 px-3">{fmt(row.parameterValue)}</td>
                            <td className="py-2 px-3">
                              {fmt(row.measuredValue)} ± {fmt(row.uncertaintyValue)}
                            </td>
                            <td className="py-2 px-3 text-sky-700 dark:text-sky-400">
                              {fmt(row.theoreticalValue)}
                            </td>
                            <td className="py-2 px-3">
                              {row.relativeErrorPercent >= 0 ? '+' : ''}
                              {fmt(row.relativeErrorPercent)} %
                            </td>
                            <td className="no-print py-2 px-2 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((d) => ({
                                    ...d,
                                    trials: d.trials.filter((t) => t.id !== row.id),
                                  }))
                                }
                                aria-label="Supprimer cette mesure"
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {tpChartSeries.length > 0 && (
                    <ScientificChart
                      title="Comparaison Théorie vs Mesures expérimentales"
                      xLabel={`Paramètre (${draft.parameterUnit})`}
                      yLabel={`${draft.measuredLabel} (${draft.measuredUnit})`}
                      xUnit={draft.parameterUnit}
                      yUnit={draft.measuredUnit}
                      exportFilePrefix="courbe_comparative_tp"
                      captureRef={tpChartCaptureRef}
                      series={tpChartSeries}
                    />
                  )}
                </div>
              )}
            </section>
          </>
        )}

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            5. Interprétation physique, limites et commentaires
          </h2>
          {draft.limitsAndWarnings && (
            <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
              <strong>Limites / Avertissements :</strong> {draft.limitsAndWarnings}
            </div>
          )}
          <textarea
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
            <ul className="list-disc pl-5 space-y-0.5">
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
