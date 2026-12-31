import writeXlsxFile from 'write-excel-file/browser';
import { stripMathDelimiters } from '../../components/scientific/MathFormula';
import { PROVENANCE_LABELS, PumpStudyRecord } from '../../core/models';
import {
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
} from '../../physics/calculations/engine';
import {
  CENTRIFUGAL_COMPRESSOR_DEFINITION,
  CENTRIFUGAL_PUMP_DEFINITION,
  FRANCIS_TURBINE_DEFINITION,
  KAPLAN_TURBINE_DEFINITION,
  PELTON_TURBINE_DEFINITION,
  PISTON_COMPRESSOR_DEFINITION,
  SCREW_COMPRESSOR_DEFINITION,
} from '../../data/machines/catalog';
import { CompressorMetrics, CompressorType } from '../../physics/machines/compressors';
import { TurbineCommonMetrics, TurbineType } from '../../physics/machines/turbines';
import type { PumpAnalysisOutput } from '../../physics/calculations/pumps';
import { buildMachineBomRows } from '../../services/export/bomExport';
import {
  createEmptyTpReport,
  FluidLabSettings,
  TpPumpReportSnapshot,
  TpReportRecord,
  TpTrialRow,
} from '../../services/storage/localStore';
import type { CustomGlbModelRecord } from '../../services/storage/customGlbStore';

export function buildCustomMachineTechnicalReport(
  record: CustomGlbModelRecord,
  settings: FluidLabSettings,
  captures?: { assembled?: string | null; exploded?: string | null }
): TpReportRecord {
  const famLabel =
    record.family === 'turbine'
      ? 'Turbine hydraulique'
      : record.family === 'compressor'
        ? 'Compresseur'
        : 'Pompe / Machine hydraulique';

  return {
    id: `rep_custom_${Date.now()}`,
    title: `Dossier CAO & nomenclature 3D — ${record.name}`,
    author: settings.userName || 'Ingénieur FLUIDLAB',
    date: new Date().toISOString().slice(0, 10),
    reportKind:
      record.family === 'turbine'
        ? 'turbine_engineering'
        : record.family === 'compressor'
          ? 'compressor_engineering'
          : 'pump_engineering',
    experimentType:
      record.family === 'turbine'
        ? 'turbine'
        : record.family === 'compressor'
          ? 'compressor'
          : 'pump',
    fluidName: famLabel,
    objective: `Documenter l’assemblage CAO glTF binaire « ${record.name} » (${record.fileName}), valider sa vue éclatée automatique (${record.explodeStrategy}) et exporter la nomenclature complète des ${record.definition.parts.length} organes.`,
    protocol: `Fichier source : ${record.fileName} (${(record.byteLength / 1024).toFixed(1)} Ko · ${record.triangleCount.toLocaleString('fr-FR')} triangles · ${record.meshCount} maillages).`,
    hypotheses:
      'Normalisation géométrique centrée à l’origine (~2,4 m) et calcul automatique des vecteurs d’éclatement à partir des centroïdes de chaque sous-ensemble.',
    methodDescription:
      'Analyse topologique glTF 2.0 hors ligne, attribution déterministe des nœuds PART_<id>, calcul des vecteurs d’éclatement et projection Canvas2D des repères numérotés.',
    limitsAndWarnings:
      record.warnings.length > 0
        ? record.warnings.join(' ; ')
        : 'Modèle conforme aux seuils de performance WebGL (Annexe B).',
    bibliographyRefs: [
      'Khronos Group — glTF 2.0 Binary (.glb) Specification.',
      'FLUIDLAB Annexe B — Pipeline CAO SolidWorks / Fusion / Blender vers glTF.',
    ],
    parameterUnit: 'm',
    measuredLabel: 'Déplacement éclatement',
    measuredUnit: 'm',
    fixedParams: {
      density: 998.2,
      viscosity: 0.001002,
      diameterMm: 100,
      lengthM: 1,
      roughnessMm: 0.045,
      d2Mm: 100,
      cd: 1,
      p0Kpa: 101.325,
    },
    trials: [],
    machineSnapshot: {
      machineId: record.definition.id,
      machineLabelFr: record.name,
      family: record.family,
      telemetrySummary: `${record.definition.parts.length} pièces · ${record.triangleCount.toLocaleString('fr-FR')} triangles · Éclatement ${record.explodeStrategy}`,
      keyMetrics: [
        { label: 'Fichier glTF binaire', value: record.fileName },
        { label: 'Taille stockage IndexedDB', value: `${(record.byteLength / 1024).toFixed(1)} Ko` },
        { label: 'Maillages / Triangles', value: `${record.meshCount} / ${record.triangleCount.toLocaleString('fr-FR')}` },
        { label: 'Stratégie d’éclatement', value: record.explodeStrategy },
      ],
      assembledImageDataUrl: captures?.assembled ?? null,
      explodedImageDataUrl: captures?.exploded ?? null,
      bomRows: buildMachineBomRows(record.definition),
    },
    comments: record.description,
    updatedAt: new Date().toISOString(),
  };
}

export function buildPumpTechnicalReport(
  study: PumpStudyRecord,
  settings: FluidLabSettings,
  precomputedAnalysis?: PumpAnalysisOutput | null
): TpReportRecord {
  const analysis = precomputedAnalysis ?? null;
  const warnings = analysis?.warnings ?? [];

  const lookupSampledHNet = (qUser: number): number => {
    if (!analysis || analysis.sampledPumpCurve.length === 0) return 0;
    let best = analysis.sampledPumpCurve[0];
    let minDist = Math.abs(best.q - qUser);
    for (const s of analysis.sampledPumpCurve) {
      const dist = Math.abs(s.q - qUser);
      if (dist < minDist) {
        minDist = dist;
        best = s;
      }
    }
    return best.hNet ?? 0;
  };

  const curveRows =
    analysis && analysis.points.length > 0
      ? analysis.points.map((pt) => ({
          q: pt.qUser,
          hM: pt.hM,
          hNetM: lookupSampledHNet(pt.qUser),
          pAbsKw: pt.pAbsKw,
          etaPercent: pt.etaPercent,
          npshrM: pt.npshrM,
        }))
      : study.points
          .filter((pt) => pt.q !== null && pt.h !== null && Number.isFinite(pt.q) && Number.isFinite(pt.h))
          .map((pt) => ({
            q: pt.q!,
            hM: pt.h!,
            hNetM: 0,
            pAbsKw: pt.pAbs,
            etaPercent: pt.etaPercent,
            npshrM: pt.npshr,
          }));

  const opFound = Boolean(
    analysis &&
      analysis.operatingPoint.found &&
      analysis.operatingPoint.qUser !== null &&
      analysis.operatingPoint.hM !== null
  );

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
          qDisplay: analysis!.operatingPoint.qUser!,
          hM: analysis!.operatingPoint.hM!,
          etaPercent: analysis!.operatingPoint.etaPercent,
          pAbsKw: analysis!.operatingPoint.pAbsKw,
          npshrM: analysis!.operatingPoint.npshrM,
          npshaM: analysis!.operatingPoint.npshaM,
          cavitationMarginM: analysis!.operatingPoint.cavitationMarginM,
        }
      : null,
    warnings: warnings.map(stripMathDelimiters),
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
      warnings.length > 0
        ? warnings.map(stripMathDelimiters).join(' ; ')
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
    machineSnapshot: {
      machineId: CENTRIFUGAL_PUMP_DEFINITION.id,
      machineLabelFr: CENTRIFUGAL_PUMP_DEFINITION.labelFr,
      family: 'pump',
      telemetrySummary: opFound
        ? `Q_op = ${analysis!.operatingPoint.qUser!.toFixed(2)} ${study.qUnit} · H_op = ${analysis!.operatingPoint.hM!.toFixed(2)} m · N = ${study.ratedSpeedRpm ?? 'N/C'} tr/min`
        : `N = ${study.ratedSpeedRpm ?? 'N/C'} tr/min`,
      bomRows: buildMachineBomRows(CENTRIFUGAL_PUMP_DEFINITION),
    },
    comments: opFound
      ? `Point de fonctionnement calculé à Q = ${analysis!.operatingPoint.qUser!.toFixed(2)} ${study.qUnit} et H = ${analysis!.operatingPoint.hM!.toFixed(2)} m.${
          analysis!.operatingPoint.cavitationMarginM !== null
            ? ` Marge cavitation (NPSHa - NPSHr) = ${analysis!.operatingPoint.cavitationMarginM.toFixed(2)} m.`
            : ''
        }`
      : stripMathDelimiters(analysis?.operatingPoint.diagnostic || '') ||
        'Données expérimentales enregistrées ; aucun point de fonctionnement calculé sur la plage saisie.',
    updatedAt: new Date().toISOString(),
  };
}

export function buildTurbineTechnicalReport(
  turbineType: TurbineType,
  metrics: TurbineCommonMetrics,
  settings: FluidLabSettings,
  captures?: { assembled?: string | null; exploded?: string | null }
): TpReportRecord {
  const def =
    turbineType === 'pelton'
      ? PELTON_TURBINE_DEFINITION
      : turbineType === 'francis'
        ? FRANCIS_TURBINE_DEFINITION
        : KAPLAN_TURBINE_DEFINITION;

  return {
    id: `rep_turbine_${Date.now()}`,
    title: `Note de calcul turbine — ${def.labelFr}`,
    author: settings.userName || 'Ingénieur FLUIDLAB',
    date: new Date().toISOString().slice(0, 10),
    reportKind: 'turbine_engineering',
    experimentType: 'turbine',
    fluidName: 'Eau pure (20 °C)',
    objective: `Analyser le fonctionnement hydraulique de la turbine ${def.labelFr}, vérifier le bilan d’énergie entre chute nette H_n et hauteur utile H_u (Euler) et contrôler le critère de cavitation de Thoma.`,
    protocol: `Régime réglé : N = ${metrics.speedRpm.toFixed(1)} tr/min, chute nette H_n = ${metrics.headNetM.toFixed(2)} m, débit turbiné Q_v = ${metrics.qM3s.toFixed(3)} m³/s.`,
    hypotheses: `Modèle de turbomachine hydraulique Grévesse (pp. 146–191) ; écoulement permanent incompressible ; g = ${settings.gravity} m/s².`,
    methodDescription:
      'Calcul du triangle des vitesses (U₁, c₁, w₁, U₂, c₂, w₂), rendement hydraulique d’Euler, pertes volumétriques et mécaniques, vitesse spécifique métrique n_q / n_s.',
    limitsAndWarnings:
      metrics.warnings.map(stripMathDelimiters).join(' ; ') || 'Aucune anomalie de cavitation détectée.',
    bibliographyRefs: [
      'Grévesse — Mécanique Appliquée : Turbines hydrauliques (pp. 146–191).',
      'CEI 60193 — Turbines hydrauliques, pompes d’accumulation et pompes-turbines : essais de réception sur modèle.',
    ],
    parameterUnit: 'm³/s',
    measuredLabel: 'Puissance utile P_u',
    measuredUnit: 'kW',
    fixedParams: {
      density: 998.2,
      viscosity: 0.001002,
      diameterMm: 1400,
      lengthM: 10,
      roughnessMm: 0.045,
      d2Mm: 1000,
      cd: 0.98,
      p0Kpa: 101.325,
    },
    trials: [],
    machineSnapshot: {
      machineId: def.id,
      machineLabelFr: def.labelFr,
      family: 'turbine',
      telemetrySummary: `Q_v = ${metrics.qM3s.toFixed(3)} m³/s · H_n = ${metrics.headNetM.toFixed(1)} m · P_u = ${metrics.shaftPowerKw.toFixed(1)} kW · η_g = ${metrics.efficiencyPercent.toFixed(1)} %`,
      keyMetrics: [
        { label: 'Débit turbiné Q_v', value: `${metrics.qM3s.toFixed(3)} m³/s` },
        { label: 'Chute nette H_n / Hauteur utile H_u', value: `${metrics.headNetM.toFixed(2)} m / ${metrics.usefulHeadM.toFixed(2)} m` },
        { label: 'Puissance utile sur l’arbre P_u', value: `${metrics.shaftPowerKw.toFixed(2)} kW` },
        { label: 'Couple moteur M', value: `${(metrics.torqueNm / 1000).toFixed(3)} kN·m` },
        { label: 'Rendement global η_g', value: `${metrics.efficiencyPercent.toFixed(2)} %` },
        { label: 'Vitesse spécifique n_q / n_s', value: `${metrics.nqMetric.toFixed(1)} / ${metrics.nsKwMetric.toFixed(0)}` },
        { label: 'Sécurité cavitation (Thoma)', value: metrics.cavitationSafe ? 'Régime sain' : 'Risque de cavitation' },
      ],
      assembledImageDataUrl: captures?.assembled ?? null,
      explodedImageDataUrl: captures?.exploded ?? null,
      bomRows: buildMachineBomRows(def),
    },
    comments: `Puissance utile calculée : ${metrics.shaftPowerKw.toFixed(1)} kW à η_g = ${metrics.efficiencyPercent.toFixed(1)} %.`,
    updatedAt: new Date().toISOString(),
  };
}

export function buildCompressorTechnicalReport(
  compressorType: CompressorType,
  metrics: CompressorMetrics,
  settings: FluidLabSettings,
  captures?: { assembled?: string | null; exploded?: string | null }
): TpReportRecord {
  const def =
    compressorType === 'piston'
      ? PISTON_COMPRESSOR_DEFINITION
      : compressorType === 'screw'
        ? SCREW_COMPRESSOR_DEFINITION
        : CENTRIFUGAL_COMPRESSOR_DEFINITION;

  return {
    id: `rep_comp_${Date.now()}`,
    title: `Note thermodynamique compresseur — ${def.labelFr}`,
    author: settings.userName || 'Ingénieur FLUIDLAB',
    date: new Date().toISOString().slice(0, 10),
    reportKind: 'compressor_engineering',
    experimentType: 'compressor',
    fluidName: `${metrics.gas.gas.labelFr} (${metrics.gas.gas.formula}, γ = ${metrics.gas.gamma.toFixed(3)})`,
    objective: `Évaluer les performances thermodynamiques du compresseur ${def.labelFr}, tracer les cycles P–V / T–s et vérifier la fermeture du bilan énergétique du 1er principe.`,
    protocol: `Rapport de pression total r = ${metrics.pressureRatioTotal.toFixed(2)} · Régime N = ${metrics.speedRpm.toFixed(0)} tr/min · Débit aspiré Q₁ = ${metrics.suctionFlowM3h.toFixed(1)} m³/h.`,
    hypotheses: `Gaz parfait à chaleurs spécifiques constantes (γ = ${metrics.gas.gamma.toFixed(3)}), compression polytropique et transformation de référence isentropique.`,
    methodDescription:
      'Calcul du travail isentropique spécifique, températures de refoulement T₂s / T₂, rendement volumétrique avec espace mort (ou rapport Vi) et bilan enthalpique fermé.',
    limitsAndWarnings:
      metrics.warnings.map(stripMathDelimiters).join(' ; ') || 'Fonctionnement dans la plage thermodynamique nominale.',
    bibliographyRefs: [
      'ISO 1217 — Compresseurs volumétriques : Essais de réception.',
      'Çengel, Y. A. & Boles, M. A. — Thermodynamique : Approche d’ingénierie.',
    ],
    parameterUnit: 'bar',
    measuredLabel: 'Puissance arbre P_arbre',
    measuredUnit: 'kW',
    fixedParams: {
      density: 1.204,
      viscosity: 0.0000182,
      diameterMm: 110,
      lengthM: 1,
      roughnessMm: 0.015,
      d2Mm: 95,
      cd: 0.98,
      p0Kpa: 101.325,
    },
    trials: [],
    machineSnapshot: {
      machineId: def.id,
      machineLabelFr: def.labelFr,
      family: 'compressor',
      telemetrySummary: `r = ${metrics.pressureRatioTotal.toFixed(2)} · T₂ = ${(metrics.t2ActualStageK - 273.15).toFixed(1)} °C · Q₁ = ${metrics.suctionFlowM3h.toFixed(1)} m³/h · P_arbre = ${metrics.energyBalance.shaftPowerKw.toFixed(2)} kW`,
      keyMetrics: [
        { label: 'Rapport de pression total r / par étage', value: `${metrics.pressureRatioTotal.toFixed(2)} / ${metrics.pressureRatioPerStage.toFixed(2)}` },
        { label: 'Température refoulement T₂ (réelle / isentropique)', value: `${(metrics.t2ActualStageK - 273.15).toFixed(1)} °C / ${(metrics.t2IsentropicStageK - 273.15).toFixed(1)} °C` },
        { label: 'Débit aspiré Q₁ / Débit massique ṁ', value: `${metrics.suctionFlowM3h.toFixed(1)} m³/h / ${metrics.massFlowKgS.toFixed(4)} kg/s` },
        { label: 'Rendement volumétrique η_v / isentropique η_s', value: `${metrics.volumetricEfficiencyPct.toFixed(1)} % / ${metrics.isentropicEfficiencyPct.toFixed(1)} %` },
        { label: 'Puissance arbre totale P_arbre', value: `${metrics.energyBalance.shaftPowerKw.toFixed(2)} kW` },
        { label: 'Résidu bilan 1er principe Δ', value: `${metrics.energyBalance.energyBalanceResidualKw.toExponential(1)} kW` },
      ],
      assembledImageDataUrl: captures?.assembled ?? null,
      explodedImageDataUrl: captures?.exploded ?? null,
      bomRows: buildMachineBomRows(def),
    },
    comments: `Puissance arbre absorbée : ${metrics.energyBalance.shaftPowerKw.toFixed(2)} kW (rendement isentropique ${metrics.isentropicEfficiencyPct.toFixed(1)} %).`,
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
