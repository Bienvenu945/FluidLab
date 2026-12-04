import { CalculationOutput, EngineResult, ModelMetadata, ValidationIssue } from '../types';
import { formatScientific, fromSI, toSI, validateNumericInput } from '../units/units';
import { DEFAULT_GRAVITY_SI } from './engine';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// 13. Pompes volumétriques (rotatives & piston) + chaîne de rendement
// Réf. : Dr. R. Saker Ouargli, Chapitre I : Les turbomachines (I.1. Pompes)
// ============================================================================
export const MODEL_VOLUMETRIC_PUMP: ModelMetadata = {
  id: 'volumetric_pump_saker_v1',
  name: 'Pompe volumétrique et chaîne de puissance électromécanique',
  version: '1.0.0',
  formulaLatex:
    'Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N, \\quad P_{\\text{hyd}} = \\Delta P \\cdot Q_v, \\quad \\eta_{\\text{global}} = \\eta_m \\cdot \\eta_p \\cdot \\eta_t',
  assumptions: [
    'Pompe volumétrique (engrenages, palettes, vis, piston/plongeur, membrane) à débit quasi-indépendant de la pression aval.',
    'Le rendement volumétrique $\\eta_v$ intègre les fuites internes (typiquement $0{,}85$ à $0{,}98$ selon $\\Delta P$ et viscosité).',
    'Une soupape de sûreté au refoulement est impérative contre les surpressions dangereuses.',
  ],
  validityDomain: '$\\mathrm{Cyl} > 0$, $N \\ge 0$, $\\Delta P \\ge 0$, $0 < \\eta_v, \\eta_p, \\eta_t, \\eta_m \\le 100\\text{ \\%}$.',
  references: [
    'Dr. R. Saker Ouargli — Cours Chapitre I : Les turbomachines (I.1. Pompes, diapos 12–20 & 47–49)',
    'Karassik, I. J. — Pump Handbook',
  ],
};

export function calculateVolumetricPump(params: {
  mode: 'rotary' | 'piston';
  displacement?: number | string;
  displacementUnit?: string; // cm3, L, m3 (per rev)
  pistonAction?: number | string; // 1, 2, 3
  pistonDiameter?: number | string;
  pistonDiameterUnit?: string;
  pistonStroke?: number | string;
  pistonStrokeUnit?: string;
  speedRpm: number | string;
  volumetricEfficiency?: number | string; // %
  deltaP: number | string;
  deltaPUnit: string;
  pumpEfficiency?: number | string; // %
  transmissionEfficiency?: number | string; // %
  motorEfficiency?: number | string; // %
  outputUnit?: string; // flowRate unit
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkN = validateNumericInput('speedRpm', 'Vitesse de rotation / cadence (N)', params.speedRpm, {
    nonNegative: true,
  });
  const checkEtaV = validateNumericInput(
    'volumetricEfficiency',
    'Rendement volumétrique (η_v)',
    params.volumetricEfficiency ?? 100,
    { min: 1, max: 100 }
  );
  const checkDp = validateNumericInput('deltaP', 'Différence de pression (ΔP = P_S - P_E)', params.deltaP, {
    nonNegative: true,
  });
  const checkEtaP = validateNumericInput(
    'pumpEfficiency',
    'Rendement pompe (η_pompe)',
    params.pumpEfficiency ?? 85,
    { min: 1, max: 100 }
  );
  const checkEtaT = validateNumericInput(
    'transmissionEfficiency',
    'Rendement transmission (η_trans)',
    params.transmissionEfficiency ?? 98,
    { min: 1, max: 100 }
  );
  const checkEtaM = validateNumericInput(
    'motorEfficiency',
    'Rendement moteur (η_moteur)',
    params.motorEfficiency ?? 92,
    { min: 1, max: 100 }
  );

  [checkN, checkEtaV, checkDp, checkEtaP, checkEtaT, checkEtaM].forEach((c) => {
    if (c.error) errors.push(c.error);
  });

  let cylSi = 0; // m^3 / rev
  let actionFactor = 1;
  let cylDisplayVal = 0;
  let cylDisplayUnit = params.displacementUnit || 'cm3';
  const inputsTrace: CalculationOutput['inputs'] = [];

  if (params.mode === 'rotary') {
    const checkCyl = validateNumericInput(
      'displacement',
      'Cylindrée (Cyl)',
      params.displacement ?? '',
      { strictlyPositive: true }
    );
    if (checkCyl.error) errors.push(checkCyl.error);
    if (errors.length > 0) return { ok: false, errors };

    cylDisplayVal = checkCyl.value!;
    cylDisplayUnit = params.displacementUnit || 'cm3';
    cylSi = toSI(cylDisplayVal, cylDisplayUnit, 'volume');
    inputsTrace.push({
      id: 'displacement',
      label: 'Cylindrée par tour',
      symbol: '\\mathrm{Cyl}',
      value: cylDisplayVal,
      unit: `${cylDisplayUnit === 'cm3' ? 'cm³' : cylDisplayUnit === 'm3' ? 'm³' : 'L'}/tr`,
      siValue: cylSi,
      siUnit: 'm³/tr',
    });
  } else {
    const checkAct = validateNumericInput('pistonAction', 'Effet du piston (k)', params.pistonAction ?? 1, {
      min: 1,
      max: 3,
    });
    const checkDiam = validateNumericInput(
      'pistonDiameter',
      'Diamètre du piston (d)',
      params.pistonDiameter ?? '',
      { strictlyPositive: true }
    );
    const checkStroke = validateNumericInput(
      'pistonStroke',
      'Course du piston (L_c)',
      params.pistonStroke ?? '',
      { strictlyPositive: true }
    );
    if (checkAct.error) errors.push(checkAct.error);
    if (checkDiam.error) errors.push(checkDiam.error);
    if (checkStroke.error) errors.push(checkStroke.error);
    if (errors.length > 0) return { ok: false, errors };

    actionFactor = Math.round(checkAct.value!);
    const dSi = toSI(checkDiam.value!, params.pistonDiameterUnit || 'mm', 'length');
    const lSi = toSI(checkStroke.value!, params.pistonStrokeUnit || 'mm', 'length');
    const areaPiston = (Math.PI * dSi * dSi) / 4;
    cylSi = actionFactor * areaPiston * lSi;
    cylDisplayVal = fromSI(cylSi, 'cm3', 'volume');

    inputsTrace.push(
      {
        id: 'pistonAction',
        label: 'Nombre d’effets (1=simple, 2=double, 3=triple)',
        symbol: 'k',
        value: actionFactor,
        unit: '-',
        siValue: actionFactor,
        siUnit: '-',
      },
      {
        id: 'pistonDiameter',
        label: 'Diamètre piston',
        symbol: 'd',
        value: checkDiam.value!,
        unit: params.pistonDiameterUnit || 'mm',
        siValue: dSi,
        siUnit: 'm',
      },
      {
        id: 'pistonStroke',
        label: 'Course piston',
        symbol: 'L_c',
        value: checkStroke.value!,
        unit: params.pistonStrokeUnit || 'mm',
        siValue: lSi,
        siUnit: 'm',
      }
    );
  }

  const nRpm = checkN.value!;
  const etaV = checkEtaV.value! / 100;
  const dpSi = toSI(checkDp.value!, params.deltaPUnit, 'pressure');
  const etaP = checkEtaP.value! / 100;
  const etaT = checkEtaT.value! / 100;
  const etaM = checkEtaM.value! / 100;

  const qThSi = cylSi * (nRpm / 60);
  const qRealSi = qThSi * etaV;
  const outUnit = params.outputUnit || 'L/min';
  const qRealOut = fromSI(qRealSi, outUnit, 'flowRate');
  const qThOut = fromSI(qThSi, outUnit, 'flowRate');

  const pHydW = dpSi * qRealSi;
  const pShaftW = pHydW / (etaP * etaT);
  const etaGlobal = etaP * etaT * etaM;
  const pElecW = pHydW / etaGlobal;
  const omega = (2 * Math.PI * nRpm) / 60;
  const torqueNm = omega > 0 ? pShaftW / omega : 0;

  const warnings: string[] = [];
  if (dpSi > 1e5 && params.mode === 'rotary') {
    warnings.push(
      'Rappel sécurité (pompes volumétriques) : installez impérativement un clapet de décharge / soupape de sûreté au refoulement afin d’éviter toute surpression.'
    );
  }
  if (etaV < 0.7) {
    warnings.push(
      'Rendement volumétrique faible (< 70 %) : signe possible d’usure interne, de cavitation à l’aspiration ou d’un fluide trop peu visqueux pour les jeux internes.'
    );
  }

  inputsTrace.push(
    {
      id: 'speedRpm',
      label: params.mode === 'rotary' ? 'Vitesse de rotation' : 'Cadence des cycles',
      symbol: 'N',
      value: nRpm,
      unit: 'tr/min',
      siValue: omega,
      siUnit: 'rad/s',
    },
    {
      id: 'volumetricEfficiency',
      label: 'Rendement volumétrique',
      symbol: '\\eta_v',
      value: checkEtaV.value!,
      unit: '%',
      siValue: etaV,
      siUnit: '-',
    },
    {
      id: 'deltaP',
      label: 'Différence de pression',
      symbol: '\\Delta P',
      value: checkDp.value!,
      unit: params.deltaPUnit,
      siValue: dpSi,
      siUnit: 'Pa',
    },
    {
      id: 'pumpEfficiency',
      label: 'Rendement pompe',
      symbol: '\\eta_{\\text{pompe}}',
      value: checkEtaP.value!,
      unit: '%',
      siValue: etaP,
      siUnit: '-',
    },
    {
      id: 'transmissionEfficiency',
      label: 'Rendement transmission',
      symbol: '\\eta_{\\text{trans}}',
      value: checkEtaT.value!,
      unit: '%',
      siValue: etaT,
      siUnit: '-',
    },
    {
      id: 'motorEfficiency',
      label: 'Rendement moteur',
      symbol: '\\eta_{\\text{moteur}}',
      value: checkEtaM.value!,
      unit: '%',
      siValue: etaM,
      siUnit: '-',
    }
  );

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'volumetric_pump',
      toolTitle:
        params.mode === 'rotary'
          ? 'Pompe volumétrique rotative'
          : `Pompe à piston (${actionFactor === 1 ? 'simple' : actionFactor === 2 ? 'double' : 'triple'} effet)`,
      model: MODEL_VOLUMETRIC_PUMP,
      inputs: inputsTrace,
      steps: [
        {
          title:
            params.mode === 'rotary'
              ? 'Débit volumique théorique et réel ($Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N$)'
              : 'Cylindrée unitaire $V_0$ et débit volumique piston',
          formulaLatex:
            params.mode === 'rotary'
              ? 'Q_v = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N'
              : 'V_0 = k \\cdot \\frac{\\pi d^2}{4} L_c, \\quad Q_v = \\eta_v \\cdot V_0 \\cdot N',
          resultText: `$Q_{v,\\text{th}} = ${formatScientific(qThOut)}\\text{ ${outUnit}}$ ; $Q_v = ${formatScientific(qRealOut)}\\text{ ${outUnit}}$ ($${formatScientific(qRealSi)}\\text{ m}^3/\\text{s}$)`,
        },
        {
          title: 'Puissance hydraulique utile ($P_{\\text{hyd}} = \\Delta P \\cdot Q_v$)',
          formulaLatex: 'P_{\\text{hyd}} = \\Delta P \\cdot Q_v',
          resultText: `$P_{\\text{hyd}} = ${formatScientific(pHydW / 1000)}\\text{ kW}$ ($${formatScientific(pHydW)}\\text{ W}$)`,
        },
        {
          title: 'Chaîne de rendement électromécanique',
          formulaLatex:
            '\\eta_{\\text{global}} = \\eta_{\\text{pompe}} \\cdot \\eta_{\\text{trans}} \\cdot \\eta_{\\text{moteur}}, \\quad P_{\\text{élec}} = \\frac{P_{\\text{hyd}}}{\\eta_{\\text{global}}}',
          resultText: `$\\eta_{\\text{global}} = ${(etaGlobal * 100).toFixed(1)}\\text{ \\%}$ ; $P_{\\text{arbre}} = ${formatScientific(pShaftW / 1000)}\\text{ kW}$ ; $P_{\\text{élec}} = ${formatScientific(pElecW / 1000)}\\text{ kW}$`,
        },
      ],
      primaryResult: {
        label: 'Débit volumique réel',
        symbol: 'Q_v',
        value: qRealOut,
        unit: outUnit,
        siValue: qRealSi,
        siUnit: 'm³/s',
        categoryLabel: `$P_{\\text{élec}} = ${formatScientific(pElecW / 1000)}\\text{ kW}$ · $\\eta_{\\text{global}} = ${(etaGlobal * 100).toFixed(1)}\\text{ \\%}$`,
      },
      secondaryResults: [
        {
          label: 'Débit théorique ($\\eta_v = 100\\text{ \\%}$)',
          symbol: 'Q_{v,\\text{th}}',
          value: qThOut,
          unit: outUnit,
          siValue: qThSi,
          siUnit: 'm³/s',
        },
        {
          label: 'Débit en m³/h',
          symbol: 'Q_v',
          value: fromSI(qRealSi, 'm3/h', 'flowRate'),
          unit: 'm³/h',
          siValue: qRealSi,
          siUnit: 'm³/s',
        },
        {
          label: 'Puissance hydraulique utile',
          symbol: 'P_{\\text{hyd}}',
          value: pHydW / 1000,
          unit: 'kW',
          siValue: pHydW,
          siUnit: 'W',
        },
        {
          label: 'Puissance absorbée à l’arbre',
          symbol: 'P_{\\text{arbre}}',
          value: pShaftW / 1000,
          unit: 'kW',
          siValue: pShaftW,
          siUnit: 'W',
        },
        {
          label: 'Puissance électrique absorbée (moteur)',
          symbol: 'P_{\\text{élec}}',
          value: pElecW / 1000,
          unit: 'kW',
          siValue: pElecW,
          siUnit: 'W',
          note: `$\\eta_{\\text{global}} = \\eta_p \\cdot \\eta_t \\cdot \\eta_m = ${(etaGlobal * 100).toFixed(1)}\\text{ \\%}$`,
        },
        {
          label: 'Couple sur l’arbre',
          symbol: 'C',
          value: torqueNm,
          unit: 'N·m',
          siValue: torqueNm,
          siUnit: 'N·m',
        },
        ...(params.mode === 'piston'
          ? [
              {
                label: 'Cylindrée équivalente par cycle',
                symbol: 'V_0',
                value: cylDisplayVal,
                unit: 'cm³/tr',
                siValue: cylSi,
                siUnit: 'm³/tr',
              },
            ]
          : []),
      ],
      interpretation: `À $${formatScientific(nRpm)}\\text{ tr/min}$ avec $\\eta_v = ${checkEtaV.value!}\\text{ \\%}$, la pompe délivre $${formatScientific(qRealOut)}\\text{ ${outUnit}}$ ($${formatScientific(fromSI(qRealSi, 'm3/h', 'flowRate'))}\\text{ m}^3/\\text{h}$). Sous $\\Delta P = ${formatScientific(checkDp.value!)}\\text{ ${params.deltaPUnit}}$, la puissance hydraulique utile est de $${formatScientific(pHydW / 1000)}\\text{ kW}$, nécessitant $${formatScientific(pShaftW / 1000)}\\text{ kW}$ à l’arbre et $${formatScientific(pElecW / 1000)}\\text{ kW}$ électriques au moteur ($\\eta_{\\text{global}} = ${(etaGlobal * 100).toFixed(1)}\\text{ \\%}$).`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 14. Écoulement de Poiseuille (§ 17) & Loi de Stokes (§ 20)
// Réf. : L. D. Landau & E. M. Lifchitz, Physique Théorique Tome 6 (Mir 1971)
// ============================================================================
export const MODEL_STOKES_POISEUILLE: ModelMetadata = {
  id: 'stokes_poiseuille_landau_v1',
  name: 'Hagen–Poiseuille (§ 17) & Loi de traînée de Stokes (§ 20)',
  version: '1.0.0',
  formulaLatex:
    'Q = \\frac{\\pi \\Delta p D^4}{128\\,\\mu L} \\; (v_{\\max} = 2\\bar{v}), \\qquad F_S = 6\\pi\\mu R u, \\; u_s = \\frac{2 g R^2 (\\rho_s - \\rho)}{9\\mu}',
  assumptions: [
    'Fluide newtonien incompressible en régime stationnaire rampant ou laminaire.',
    'Poiseuille (§ 17) : profil parabolique établi $v(r) = v_{\\max}(1 - r^2/R^2)$, valide pour $Re < 2\\,300$.',
    'Stokes (§ 20) : sphère rigide isolée en milieu infini pour de faibles nombres de Reynolds particulaires ($Re_p \\ll 1$).',
  ],
  validityDomain: 'Poiseuille : $Re < 2\\,300$ ; Loi de Stokes : $Re_p = \\frac{\\rho |u| (2R)}{\\mu} < 1$.',
  references: [
    'Landau, L. D. & Lifchitz, E. M. — Physique Théorique, Tome 6 : Mécanique des fluides (Mir, 1971), § 17 & § 20',
  ],
};

export function calculateStokesPoiseuille(params: {
  mode: 'poiseuille' | 'stokes';
  diameter?: number | string;
  diameterUnit?: string;
  length?: number | string;
  lengthUnit?: string;
  deltaP?: number | string;
  deltaPUnit?: string;
  particleRadius?: number | string;
  particleRadiusUnit?: string;
  particleDensity?: number | string;
  particleDensityUnit?: string;
  density: number | string;
  densityUnit: string;
  viscosity: number | string;
  viscosityUnit: string;
  gravity?: number;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkRho = validateNumericInput('density', 'Masse volumique du fluide (ρ)', params.density, {
    strictlyPositive: true,
  });
  const checkMu = validateNumericInput('viscosity', 'Viscosité dynamique (μ)', params.viscosity, {
    strictlyPositive: true,
  });
  if (checkRho.error) errors.push(checkRho.error);
  if (checkMu.error) errors.push(checkMu.error);

  const g = params.gravity || DEFAULT_GRAVITY_SI;

  if (params.mode === 'poiseuille') {
    const checkD = validateNumericInput('diameter', 'Diamètre intérieur (D)', params.diameter ?? '', {
      strictlyPositive: true,
    });
    const checkL = validateNumericInput('length', 'Longueur du tube (L)', params.length ?? '', {
      strictlyPositive: true,
    });
    const checkDp = validateNumericInput('deltaP', 'Chute de pression (Δp)', params.deltaP ?? '', {
      nonNegative: true,
    });
    [checkD, checkL, checkDp].forEach((c) => {
      if (c.error) errors.push(c.error);
    });
    if (errors.length > 0) return { ok: false, errors };

    const rhoSi = toSI(checkRho.value!, params.densityUnit, 'density');
    const muSi = toSI(checkMu.value!, params.viscosityUnit, 'dynamicViscosity');
    const DSi = toSI(checkD.value!, params.diameterUnit || 'mm', 'length');
    const LSi = toSI(checkL.value!, params.lengthUnit || 'm', 'length');
    const dpSi = toSI(checkDp.value!, params.deltaPUnit || 'kPa', 'pressure');

    const QSi = (Math.PI * dpSi * Math.pow(DSi, 4)) / (128 * muSi * LSi);
    const A = (Math.PI * DSi * DSi) / 4;
    const vMean = QSi / A;
    const vMax = 2 * vMean;
    const tauWall = (dpSi * DSi) / (4 * LSi);
    const re = (rhoSi * vMean * DSi) / muSi;

    const outUnit = params.outputUnit || 'L/s';
    const QOut = fromSI(QSi, outUnit, 'flowRate');

    const warnings: string[] = [];
    if (re >= 2300) {
      warnings.push(
        `Nombre de Reynolds $Re = ${formatScientific(re, 0)} \\ge 2\\,300$ : l’écoulement n’est plus laminaire ; la loi de Hagen–Poiseuille n’est plus valide (utilisez Darcy–Weisbach / Colebrook-White).`
      );
    }

    return {
      ok: true,
      data: {
        id: makeId('calc'),
        toolId: 'stokes_poiseuille',
        toolTitle: 'Écoulement de Poiseuille (Landau § 17)',
        model: MODEL_STOKES_POISEUILLE,
        inputs: [
          { id: 'diameter', label: 'Diamètre $D$', symbol: 'D', value: checkD.value!, unit: params.diameterUnit || 'mm', siValue: DSi, siUnit: 'm' },
          { id: 'length', label: 'Longueur $L$', symbol: 'L', value: checkL.value!, unit: params.lengthUnit || 'm', siValue: LSi, siUnit: 'm' },
          { id: 'deltaP', label: 'Chute de pression $\\Delta p$', symbol: '\\Delta p', value: checkDp.value!, unit: params.deltaPUnit || 'kPa', siValue: dpSi, siUnit: 'Pa' },
          { id: 'density', label: 'Masse volumique $\\rho$', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rhoSi, siUnit: 'kg/m³' },
          { id: 'viscosity', label: 'Viscosité dynamique $\\mu$', symbol: '\\mu', value: checkMu.value!, unit: params.viscosityUnit, siValue: muSi, siUnit: 'Pa·s' },
        ],
        steps: [
          {
            title: 'Débit exact de Poiseuille (profil parabolique)',
            formulaLatex: 'Q = \\frac{\\pi \\Delta p R^4}{8\\mu L} = \\frac{\\pi \\Delta p D^4}{128\\mu L}',
            resultText: `$Q = ${formatScientific(QSi)}\\text{ m}^3/\\text{s}$ ($${formatScientific(QOut)}\\text{ ${outUnit}}$)`,
          },
          {
            title: 'Vitesse moyenne, vitesse maximale axiale et contrainte pariétale',
            formulaLatex: '\\bar{v} = \\frac{Q}{A}, \\quad v_{\\max} = 2\\bar{v}, \\quad \\tau_p = \\frac{\\Delta p\\, D}{4L}',
            resultText: `$\\bar{v} = ${formatScientific(vMean)}\\text{ m/s}$ ; $v_{\\max} = ${formatScientific(vMax)}\\text{ m/s}$ ; $\\tau_p = ${formatScientific(tauWall)}\\text{ Pa}$`,
          },
          {
            title: 'Contrôle du régime laminaire ($Re < 2\\,300$)',
            formulaLatex: 'Re = \\frac{\\rho \\bar{v} D}{\\mu}',
            resultText: `$Re = ${formatScientific(re, 1)}$ (${re < 2300 ? 'laminaire valide' : 'hors domaine laminaire'})`,
          },
        ],
        primaryResult: {
          label: 'Débit volumique laminaire',
          symbol: 'Q',
          value: QOut,
          unit: outUnit,
          siValue: QSi,
          siUnit: 'm³/s',
          categoryLabel: `$Re = ${formatScientific(re, 0)}$ · $v_{\\max} = 2\\bar{v} = ${formatScientific(vMax)}\\text{ m/s}$`,
        },
        secondaryResults: [
          { label: 'Vitesse moyenne débitante', symbol: '\\bar{v}', value: vMean, unit: 'm/s', siValue: vMean, siUnit: 'm/s' },
          { label: 'Vitesse maximale sur l’axe ($r = 0$)', symbol: 'v_{\\max}', value: vMax, unit: 'm/s', siValue: vMax, siUnit: 'm/s', note: 'Profil parabolique $v(r) = v_{\\max}(1 - r^2/R^2)$ (Landau § 17).' },
          { label: 'Contrainte de cisaillement à la paroi', symbol: '\\tau_p', value: tauWall, unit: 'Pa', siValue: tauWall, siUnit: 'Pa' },
          { label: 'Nombre de Reynolds', symbol: 'Re', value: re, unit: '-', siValue: re, siUnit: '-' },
        ],
        interpretation: `En régime laminaire établi de Poiseuille, la dépendance en $D^4$ donne $Q = ${formatScientific(QOut)}\\text{ ${outUnit}}$. La vitesse maximale sur l’axe atteint exactement le double de la vitesse moyenne ($v_{\\max} = ${formatScientific(vMax)}\\text{ m/s}$).`,
        warnings,
        timestamp: new Date().toISOString(),
      },
    };
  }

  // Stokes mode (§ 20)
  const checkR = validateNumericInput('particleRadius', 'Rayon de la sphère (R)', params.particleRadius ?? '', {
    strictlyPositive: true,
  });
  const checkRhos = validateNumericInput('particleDensity', 'Masse volumique sphère (ρ_s)', params.particleDensity ?? '', {
    strictlyPositive: true,
  });
  [checkR, checkRhos].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const rhoSi = toSI(checkRho.value!, params.densityUnit, 'density');
  const muSi = toSI(checkMu.value!, params.viscosityUnit, 'dynamicViscosity');
  const RSi = toSI(checkR.value!, params.particleRadiusUnit || 'mm', 'length');
  const rhosSi = toSI(checkRhos.value!, params.particleDensityUnit || 'kg/m3', 'density');

  const uTerminal = (2 * g * RSi * RSi * (rhosSi - rhoSi)) / (9 * muSi);
  const absU = Math.abs(uTerminal);
  const stokesForce = 6 * Math.PI * muSi * RSi * absU;
  const reParticle = (rhoSi * absU * (2 * RSi)) / muSi;

  const warnings: string[] = [];
  if (reParticle >= 1) {
    warnings.push(
      `Nombre de Reynolds particulaire $Re_p = ${formatScientific(reParticle, 2)} \\ge 1$ : hors domaine de validité asymptotique de la loi de Stokes ($Re_p \\ll 1$, Landau § 20). Utilisez une corrélation avec traînée d’Oseen ou Schiller–Naumann.`
    );
  } else if (reParticle >= 0.3) {
    warnings.push(
      `$Re_p = ${formatScientific(reParticle, 2)}$ : l’approximation linéaire de Stokes commence à subir la correction inertielle d’Oseen ($1 + \\frac{3}{16}Re_p$).`
    );
  }

  const outVelUnit = params.outputUnit && ['m/s', 'cm/s', 'km/h'].includes(params.outputUnit)
    ? params.outputUnit
    : 'm/s';
  const uOut = fromSI(uTerminal, outVelUnit, 'velocity');

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'stokes_poiseuille',
      toolTitle: 'Loi de Stokes — Sédimentation (Landau § 20)',
      model: MODEL_STOKES_POISEUILLE,
      inputs: [
        { id: 'particleRadius', label: 'Rayon sphère $R$', symbol: 'R', value: checkR.value!, unit: params.particleRadiusUnit || 'mm', siValue: RSi, siUnit: 'm' },
        { id: 'particleDensity', label: 'Masse vol. sphère $\\rho_s$', symbol: '\\rho_s', value: checkRhos.value!, unit: params.particleDensityUnit || 'kg/m3', siValue: rhosSi, siUnit: 'kg/m³' },
        { id: 'density', label: 'Masse vol. fluide $\\rho$', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rhoSi, siUnit: 'kg/m³' },
        { id: 'viscosity', label: 'Viscosité dynamique $\\mu$', symbol: '\\mu', value: checkMu.value!, unit: params.viscosityUnit, siValue: muSi, siUnit: 'Pa·s' },
      ],
      steps: [
        {
          title: 'Équilibre poids apparent = traînée visqueuse de Stokes',
          formulaLatex: '\\frac{4}{3}\\pi R^3 (\\rho_s - \\rho) g = 6\\pi\\mu R\\,u_s \\implies u_s = \\frac{2 g R^2 (\\rho_s - \\rho)}{9\\mu}',
          resultText: `$u_s = ${formatScientific(uTerminal)}\\text{ m/s}$`,
        },
        {
          title: 'Force de traînée de Stokes et vérification $Re_p \\ll 1$',
          formulaLatex: 'F_S = 6\\pi\\mu R\\,|u_s|, \\qquad Re_p = \\frac{\\rho\\,|u_s|\\,(2R)}{\\mu}',
          resultText: `$F_S = ${formatScientific(stokesForce)}\\text{ N}$ ; $Re_p = ${formatScientific(reParticle, 3)}$`,
        },
      ],
      primaryResult: {
        label: uTerminal >= 0 ? 'Vitesse limite de sédimentation' : 'Vitesse limite d’ascension',
        symbol: 'u_s',
        value: uOut,
        unit: outVelUnit,
        siValue: uTerminal,
        siUnit: 'm/s',
        categoryLabel: `$Re_p = ${formatScientific(reParticle, 3)}$ (${reParticle < 1 ? 'Stokes valide' : 'hors Stokes'})`,
      },
      secondaryResults: [
        { label: 'Force de traînée de Stokes', symbol: 'F_S', value: stokesForce, unit: 'N', siValue: stokesForce, siUnit: 'N' },
        { label: 'Reynolds particulaire (diamètre $2R$)', symbol: 'Re_p', value: reParticle, unit: '-', siValue: reParticle, siUnit: '-' },
        { label: 'Vitesse en mm/s', symbol: 'u_s', value: uTerminal * 1000, unit: 'mm/s', siValue: uTerminal, siUnit: 'm/s' },
      ],
      interpretation: `Une particule sphérique de rayon $${formatScientific(checkR.value!)}\\text{ ${params.particleRadiusUnit || 'mm'}}$ ($\\rho_s = ${formatScientific(rhosSi)}\\text{ kg/m}^3$) dans ce fluide atteint une vitesse limite de $${formatScientific(uTerminal)}\\text{ m/s}$ (${uTerminal >= 0 ? 'chute' : 'remontée'}), sous une traînée visqueuse $F_S = ${formatScientific(stokesForce)}\\text{ N}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 15. Dynamique des gaz compressibles & relations isentropiques de Saint-Venant
// Réf. : L. D. Landau & E. M. Lifchitz, Tome 6, Ch. IX–X (§ 83–90)
// ============================================================================
export const MODEL_COMPRESSIBLE: ModelMetadata = {
  id: 'compressible_isentropic_landau_v1',
  name: 'Écoulement compressible isentropique (vitesse du son, Mach & arrêt)',
  version: '1.0.0',
  formulaLatex:
    'c = \\sqrt{\\gamma R_s T}, \\quad M = \\frac{v}{c}, \\quad \\frac{T_0}{T} = 1 + \\frac{\\gamma - 1}{2}M^2, \\quad \\frac{p_0}{p} = \\left(\\frac{T_0}{T}\\right)^{\\frac{\\gamma}{\\gamma - 1}}',
  assumptions: [
    'Gaz parfait calorifiquement parfait ($\\gamma$ et $R_s$ constants sur la plage de température).',
    'Évolution adiabatique réversible (isentropique) sans onde de choc.',
    'Au-delà de $M \\ge 0{,}3$, la compressibilité impose la relation de Saint-Venant à la place de Bernoulli incompressible.',
  ],
  validityDomain: '$T > 0\\text{ K}$ ($-273{,}15\\text{ °C}$), $p > 0$, $\\gamma > 1$, $R_s > 0$, $v \\ge 0$.',
  references: [
    'Landau, L. D. & Lifchitz, E. M. — Physique Théorique, Tome 6 : Mécanique des fluides (Mir, 1971), Ch. IX–X (§ 83–90)',
  ],
};

export function calculateCompressibleFlow(params: {
  temperatureC: number | string;
  staticPressure: number | string;
  staticPressureUnit: string;
  velocity: number | string;
  velocityUnit: string;
  gamma?: number | string;
  specificGasConstant?: number | string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkT = validateNumericInput('temperatureC', 'Température statique (T)', params.temperatureC, {
    min: -270,
  });
  const checkP = validateNumericInput('staticPressure', 'Pression statique (p)', params.staticPressure, {
    strictlyPositive: true,
  });
  const checkV = validateNumericInput('velocity', 'Vitesse d’écoulement (v)', params.velocity, {
    nonNegative: true,
  });
  const checkGamma = validateNumericInput('gamma', 'Exposant isentropique (γ)', params.gamma ?? 1.4, {
    min: 1.05,
    max: 1.8,
  });
  const checkRs = validateNumericInput(
    'specificGasConstant',
    'Constante spécifique du gaz (R_s)',
    params.specificGasConstant ?? 287.058,
    { strictlyPositive: true }
  );

  [checkT, checkP, checkV, checkGamma, checkRs].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const T_C = checkT.value!;
  const T_K = T_C + 273.15;
  const pSi = toSI(checkP.value!, params.staticPressureUnit, 'pressure');
  const vSi = toSI(checkV.value!, params.velocityUnit, 'velocity');
  const gamma = checkGamma.value!;
  const Rs = checkRs.value!;

  const cSound = Math.sqrt(gamma * Rs * T_K);
  const mach = vSi / cSound;
  const factorT = 1 + ((gamma - 1) / 2) * mach * mach;
  const factorP = Math.pow(factorT, gamma / (gamma - 1));
  const T0_K = T_K * factorT;
  const p0Si = pSi * factorP;
  const rhoStatic = pSi / (Rs * T_K);
  const rho0 = p0Si / (Rs * T0_K);
  const criticalRatio = Math.pow(2 / (gamma + 1), gamma / (gamma - 1));

  let regimeLabel = 'Incompressible / quasi-incompressible ($M < 0{,}3$)';
  const warnings: string[] = [];
  if (mach >= 0.3 && mach < 0.8) {
    regimeLabel = 'Subsonique compressible ($0{,}3 \\le M < 0{,}8$)';
    warnings.push(
      '$M \\ge 0{,}3$ : la variation de masse volumique dépasse $\\sim 5\\text{ \\%}$ ; les formules incompressibles (Bernoulli simple) ne sont plus valides.'
    );
  } else if (mach >= 0.8 && mach <= 1.2) {
    regimeLabel = 'Régime transsonique ($0{,}8 \\le M \\le 1{,}2$)';
    warnings.push(
      'Zone transsonique : apparition possible d’ondes de choc droites ou obliques locales (discontinuités de Rankine–Hugoniot non isentropiques).'
    );
  } else if (mach > 1.2) {
    regimeLabel = 'Régime supersonique ($M > 1{,}2$)';
    warnings.push(
      'Écoulement supersonique : les relations $p_0/p$ et $T_0/T$ calculées supposent un ralentissement isentropique sans choc droit amont.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'compressible',
      toolTitle: 'Écoulement compressible isentropique (Landau § 83)',
      model: MODEL_COMPRESSIBLE,
      inputs: [
        { id: 'temperatureC', label: 'Température statique $T$', symbol: 'T', value: T_C, unit: '°C', siValue: T_K, siUnit: 'K' },
        { id: 'staticPressure', label: 'Pression statique $p$', symbol: 'p', value: checkP.value!, unit: params.staticPressureUnit, siValue: pSi, siUnit: 'Pa' },
        { id: 'velocity', label: 'Vitesse $v$', symbol: 'v', value: checkV.value!, unit: params.velocityUnit, siValue: vSi, siUnit: 'm/s' },
        { id: 'gamma', label: 'Exposant isentropique $\\gamma$', symbol: '\\gamma', value: gamma, unit: '-', siValue: gamma, siUnit: '-' },
        { id: 'specificGasConstant', label: 'Constante spécifique $R_s$', symbol: 'R_s', value: Rs, unit: 'J/(kg·K)', siValue: Rs, siUnit: 'J/(kg·K)' },
      ],
      steps: [
        {
          title: 'Vitesse du son et nombre de Mach',
          formulaLatex: 'c = \\sqrt{\\gamma R_s T}, \\qquad M = \\frac{v}{c}',
          resultText: `$c = ${formatScientific(cSound)}\\text{ m/s}$ ; $M = ${formatScientific(mach, 3)}$`,
        },
        {
          title: 'Température et pression d’arrêt isentropiques (Saint-Venant)',
          formulaLatex: 'T_0 = T\\left(1 + \\frac{\\gamma - 1}{2}M^2\\right), \\qquad p_0 = p\\left(\\frac{T_0}{T}\\right)^{\\frac{\\gamma}{\\gamma - 1}}',
          resultText: `$T_0 = ${formatScientific(T0_K)}\\text{ K}$ ($${formatScientific(T0_K - 273.15)}\\text{ °C}$) ; $p_0 = ${formatScientific(p0Si / 1000)}\\text{ kPa}$`,
        },
      ],
      primaryResult: {
        label: 'Nombre de Mach',
        symbol: 'M',
        value: mach,
        unit: '-',
        siValue: mach,
        siUnit: '-',
        categoryLabel: regimeLabel,
      },
      secondaryResults: [
        { label: 'Vitesse du son locale', symbol: 'c', value: cSound, unit: 'm/s', siValue: cSound, siUnit: 'm/s' },
        {
          label: 'Pression d’arrêt isentropique',
          symbol: 'p_0',
          value: fromSI(p0Si, params.staticPressureUnit, 'pressure'),
          unit: params.staticPressureUnit,
          siValue: p0Si,
          siUnit: 'Pa',
        },
        { label: 'Température d’arrêt totale', symbol: 'T_0', value: T0_K - 273.15, unit: '°C', siValue: T0_K, siUnit: 'K', note: `$${formatScientific(T0_K)}\\text{ K}$` },
        { label: 'Masse volumique statique / d’arrêt', symbol: '\\rho / \\rho_0', value: rhoStatic, unit: 'kg/m³', siValue: rhoStatic, siUnit: 'kg/m³', note: `$\\rho_0 = ${formatScientific(rho0)}\\text{ kg/m}^3$` },
        { label: 'Rapport critique sonique ($M = 1$)', symbol: 'p^*/p_0', value: criticalRatio, unit: '-', siValue: criticalRatio, siUnit: '-' },
      ],
      interpretation: `À $T = ${formatScientific(T_C)}\\text{ °C}$, la célérité du son vaut $c = ${formatScientific(cSound)}\\text{ m/s}$, donnant $M = ${formatScientific(mach, 3)}$ (${regimeLabel}). L’arrêt isentropique élève la pression de $${formatScientific(checkP.value!)}$ à $${formatScientific(fromSI(p0Si, params.staticPressureUnit, 'pressure'))}\\text{ ${params.staticPressureUnit}}$ et la température totale à $${formatScientific(T0_K - 273.15)}\\text{ °C}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}
