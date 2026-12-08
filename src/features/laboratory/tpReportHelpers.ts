import writeXlsxFile from 'write-excel-file/browser';
import { PROVENANCE_LABELS, PumpStudyRecord } from '../../core/models';
import {
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
} from '../../physics/calculations/engine';
import { analyzePumpStudy, computeNetworkHeadM } from '../../physics/calculations/pumps';
import {
  createEmptyTpReport,
  FluidLabSettings,
  TpPumpReportSnapshot,
  TpReportRecord,
  TpTrialRow,
} from '../../services/storage/localStore';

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

export function computeTheoreticalTpValue(
  paramVal: number,
  current: TpReportRecord,
  gravity: number
): number | null {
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
      gravity,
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
      gravity,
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
}

export function buildExampleTpReport(settings: FluidLabSettings): TpReportRecord {
  const base = createEmptyTpReport(settings);
  const samplePairs = [
    { q: 0.25, m: 0.056, u: 0.008 },
    { q: 0.45, m: 0.162, u: 0.012 },
    { q: 0.65, m: 0.325, u: 0.018 },
    { q: 0.85, m: 0.542, u: 0.025 },
    { q: 1.05, m: 0.810, u: 0.030 },
  ];
  const trials: TpTrialRow[] = samplePairs.map((pt, idx) => {
    const theo = computeTheoreticalTpValue(pt.q, base, settings.gravity) ?? 0;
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

  return {
    ...base,
    title: 'Exemple de TP — Pertes de charge (jeu de démonstration)',
    trials,
    comments:
      'Jeu de démonstration : les mesures suivent la tendance quadratique de Darcy-Weisbach.',
  };
}

function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) && typeof value === 'string' ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function getSafeReportFileName(title: string): string {
  return title.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60).toLowerCase() || 'rapport_fluidlab';
}

export function exportReportCsv(draft: TpReportRecord): void {
  const safeBaseName = getSafeReportFileName(draft.title);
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
}

export async function exportReportXlsx(draft: TpReportRecord): Promise<void> {
  const safeBaseName = getSafeReportFileName(draft.title);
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
}

export function exportReportJson(draft: TpReportRecord): void {
  const safeBaseName = getSafeReportFileName(draft.title);
  const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeBaseName}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
