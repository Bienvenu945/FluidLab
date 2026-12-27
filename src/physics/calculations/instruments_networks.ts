import { CalculationOutput, EngineResult, ModelMetadata, ValidationIssue } from '../types';
import { formatScientific, fromSI, toSI, validateNumericInput } from '../units/units';
import { DEFAULT_GRAVITY_SI, solveFrictionFactor } from './engine';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// 9. Tube de Pitot / Sonde de Prandtl : v = Cp * sqrt(2 * deltaP / rho)
// ============================================================================
export const MODEL_PITOT: ModelMetadata = {
  id: 'pitot_prandtl_v1',
  name: 'Tube de Pitot / Sonde de Prandtl',
  version: '1.0.0',
  formulaLatex: 'v = C_p \\sqrt{\\frac{2\\,\\Delta p}{\\rho}}',
  assumptions: [
    'Écoulement incompressible et stationnaire le long de la ligne de courant d’arrêt.',
    'Pour un gaz, validité limitée à $Ma < 0{,}3$ (au-delà, corrections de compressibilité isentropiques requises).',
    'Axe de la sonde aligné parallèlement au vecteur vitesse local.',
  ],
  validityDomain: '$\\Delta p \\ge 0$, $\\rho > 0$, $0{,}8 \\le C_p \\le 1{,}05$.',
  references: [
    'ISO 3966 — Mesurage du débit des fluides dans les conduites fermées : Méthode d’exploration du champ des vitesses au moyen de tubes de Pitot doubles',
    'Comolet, R. — Mécanique expérimentale des fluides, Tome 2',
  ],
};

export function calculatePitotVelocity(params: {
  deltaP: number | string;
  deltaPUnit: string;
  density: number | string;
  densityUnit: string;
  cp?: number | string;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkDp = validateNumericInput('deltaP', 'Pression dynamique (Δp = p_arrêt - p_stat)', params.deltaP, {
    nonNegative: true,
  });
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, {
    strictlyPositive: true,
  });
  const checkCp = validateNumericInput('cp', 'Coefficient de sonde (Cp)', params.cp ?? 1, {
    min: 0.7,
    max: 1.05,
  });
  if (checkDp.error) errors.push(checkDp.error);
  if (checkRho.error) errors.push(checkRho.error);
  if (checkCp.error) errors.push(checkCp.error);
  if (errors.length > 0) return { ok: false, errors };

  const dp_si = toSI(checkDp.value!, params.deltaPUnit, 'pressure');
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const cp = checkCp.value!;

  const v_si = cp * Math.sqrt((2 * dp_si) / rho_si);
  const outUnit = params.outputUnit || 'm/s';
  const v_out = fromSI(v_si, outUnit, 'velocity');

  const warnings: string[] = [];
  if (rho_si < 5 && v_si > 100) {
    warnings.push(
      'Vitesse élevée dans un gaz (> 100 m/s, Ma > 0,3 dans l’air à 20 °C) : le modèle incompressible sous-estime ou biaise la vitesse ; appliquer la relation de Saint-Venant compressible.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'pitot',
      toolTitle: 'Tube de Pitot / Prandtl',
      model: MODEL_PITOT,
      inputs: [
        { id: 'deltaP', label: 'Pression dynamique $\\Delta p$', symbol: '\\Delta p', value: checkDp.value!, unit: params.deltaPUnit, siValue: dp_si, siUnit: 'Pa' },
        { id: 'density', label: 'Masse volumique', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rho_si, siUnit: 'kg/m³' },
        { id: 'cp', label: 'Coefficient d’étalonnage', symbol: 'C_p', value: cp, unit: '-', siValue: cp, siUnit: '-' },
      ],
      steps: [
        {
          title: 'Conversion en unités SI',
          resultText: `$\\Delta p = ${formatScientific(dp_si)}\\text{ Pa}$ ; $\\rho = ${formatScientific(rho_si)}\\text{ kg/m}^3$`,
        },
        {
          title: 'Calcul de la vitesse locale',
          formulaLatex: 'v = C_p \\sqrt{\\frac{2\\Delta p}{\\rho}}',
          substitution: `v = ${cp} \\sqrt{\\frac{2 \\times ${formatScientific(dp_si)}}{${formatScientific(rho_si)}}}`,
          resultText: `$v = ${formatScientific(v_si)}\\text{ m/s}$`,
        },
      ],
      primaryResult: {
        label: 'Vitesse locale',
        symbol: 'v',
        value: v_out,
        unit: outUnit,
        siValue: v_si,
        siUnit: 'm/s',
      },
      secondaryResults: [
        {
          label: 'Vitesse en km/h',
          symbol: 'v',
          value: fromSI(v_si, 'km/h', 'velocity'),
          unit: 'km/h',
          siValue: v_si,
          siUnit: 'm/s',
        },
        {
          label: 'Hauteur cinétique équivalente',
          symbol: 'v^2/(2g)',
          value: (v_si * v_si) / (2 * DEFAULT_GRAVITY_SI),
          unit: 'm',
          siValue: (v_si * v_si) / (2 * DEFAULT_GRAVITY_SI),
          siUnit: 'm',
        },
      ],
      interpretation: `Pour une pression différentielle de $${formatScientific(dp_si)}\\text{ Pa}$ dans un fluide de masse volumique $${formatScientific(rho_si)}\\text{ kg/m}^3$, la vitesse locale au point de mesure vaut $${formatScientific(v_out)}\\text{ ${outUnit}}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 10. Diaphragme / Plaque à orifice (base ISO 5167)
// ============================================================================
export const MODEL_ORIFICE: ModelMetadata = {
  id: 'orifice_iso5167_v1',
  name: 'Diaphragme / Plaque à orifice (base ISO 5167)',
  version: '1.0.0',
  formulaLatex:
    'Q = C_d \\frac{A_2}{\\sqrt{1 - \\beta^4}} \\sqrt{\\frac{2\\,\\Delta p}{\\rho}}, \\quad \\beta = \\frac{d}{D}',
  assumptions: [
    'Fluide incompressible et écoulement permanent en charge.',
    'Coefficient de décharge $C_d$ saisi par l’utilisateur (ordre de grandeur usuel $\\approx 0{,}60\\text{–}0{,}62$ pour prises aux brides/$D$ et $D/2$ en régime turbulent élevé, ou Reader-Harris/Gallagher ISO 5167-2).',
    'Longueurs droites amont et aval suffisantes pour un profil de vitesse établi.',
  ],
  validityDomain: '$0 < d < D$, $0{,}20 \\le \\beta \\le 0{,}75$ recommandé (ISO 5167-2), $\\Delta p \\ge 0$, $C_d > 0$.',
  references: [
    'ISO 5167-2 — Mesure de débit des fluides au moyen d’appareils déprimogènes : Diaphragmes',
    'Çengel & Cimbala — Mécanique des fluides, chap. 8 (Mesure de débit)',
  ],
};

export function calculateOrificeFlow(params: {
  pipeDiameter: number | string;
  pipeDiameterUnit: string;
  orificeDiameter: number | string;
  orificeDiameterUnit: string;
  deltaP: number | string;
  deltaPUnit: string;
  density: number | string;
  densityUnit: string;
  cd?: number | string;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkD = validateNumericInput('pipeDiameter', 'Diamètre de conduite (D)', params.pipeDiameter, { strictlyPositive: true });
  const checkd = validateNumericInput('orificeDiameter', 'Diamètre de l’orifice (d)', params.orificeDiameter, { strictlyPositive: true });
  const checkDp = validateNumericInput('deltaP', 'Pression différentielle (Δp)', params.deltaP, { nonNegative: true });
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, { strictlyPositive: true });
  const checkCd = validateNumericInput('cd', 'Coefficient de décharge (Cd)', params.cd ?? 0.61, { min: 0.4, max: 0.99 });

  [checkD, checkd, checkDp, checkRho, checkCd].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const D_si = toSI(checkD.value!, params.pipeDiameterUnit, 'length');
  const d_si = toSI(checkd.value!, params.orificeDiameterUnit, 'length');
  if (d_si >= D_si) {
    return {
      ok: false,
      errors: [
        {
          field: 'orificeDiameter',
          message: 'Le diamètre de l’orifice (d) doit être strictement inférieur au diamètre de conduite (D).',
        },
      ],
    };
  }

  const dp_si = toSI(checkDp.value!, params.deltaPUnit, 'pressure');
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const cd = checkCd.value!;

  const beta = d_si / D_si;
  const A2 = (Math.PI * d_si * d_si) / 4;
  const Q_si = (cd * A2 * Math.sqrt((2 * dp_si) / rho_si)) / Math.sqrt(1 - Math.pow(beta, 4));
  const outUnit = params.outputUnit || 'L/s';
  const Q_out = fromSI(Q_si, outUnit, 'flowRate');

  // Permanent pressure loss approximation across an orifice plate (ISO 5167-2 / Miller)
  const permLossRatio = (Math.sqrt(1 - Math.pow(beta, 4) * (1 - cd * cd)) - cd * beta * beta) /
    (Math.sqrt(1 - Math.pow(beta, 4) * (1 - cd * cd)) + cd * beta * beta);
  const permLossPa = dp_si * Math.max(0, Math.min(1, permLossRatio));

  const warnings: string[] = [];
  if (beta < 0.2 || beta > 0.75) {
    warnings.push(
      `Rapport des diamètres $\\beta = ${beta.toFixed(3)}$ hors plage usuelle ISO 5167-2 $[0{,}20\\,;\\,0{,}75]$ : $C_d$ peut s’écarter significativement de la valeur saisie.`
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'orifice',
      toolTitle: 'Diaphragme (plaque à orifice)',
      model: MODEL_ORIFICE,
      inputs: [
        { id: 'pipeDiameter', label: 'Diamètre conduite $D$', symbol: 'D', value: checkD.value!, unit: params.pipeDiameterUnit, siValue: D_si, siUnit: 'm' },
        { id: 'orificeDiameter', label: 'Diamètre orifice $d$', symbol: 'd', value: checkd.value!, unit: params.orificeDiameterUnit, siValue: d_si, siUnit: 'm' },
        { id: 'deltaP', label: 'Pression différentielle $\\Delta p$', symbol: '\\Delta p', value: checkDp.value!, unit: params.deltaPUnit, siValue: dp_si, siUnit: 'Pa' },
        { id: 'density', label: 'Masse volumique $\\rho$', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rho_si, siUnit: 'kg/m³' },
        { id: 'cd', label: 'Coefficient de décharge $C_d$', symbol: 'C_d', value: cd, unit: '-', siValue: cd, siUnit: '-' },
      ],
      steps: [
        {
          title: 'Rapport des diamètres $\\beta$ et section d’orifice',
          formulaLatex: '\\beta = \\frac{d}{D}, \\quad A_2 = \\frac{\\pi d^2}{4}',
          resultText: `$\\beta = ${beta.toFixed(4)}$ ; $A_2 = ${formatScientific(A2)}\\text{ m}^2$`,
        },
        {
          title: 'Calcul du débit volumique',
          formulaLatex: 'Q = C_d \\frac{A_2}{\\sqrt{1 - \\beta^4}} \\sqrt{\\frac{2\\Delta p}{\\rho}}',
          resultText: `$Q = ${formatScientific(Q_si)}\\text{ m}^3/\\text{s}$`,
        },
      ],
      primaryResult: {
        label: 'Débit volumique',
        symbol: 'Q',
        value: Q_out,
        unit: outUnit,
        siValue: Q_si,
        siUnit: 'm³/s',
        categoryLabel: `$\\beta = ${beta.toFixed(3)}$`,
      },
      secondaryResults: [
        { label: 'Débit massique', symbol: '\\dot{m}', value: rho_si * Q_si, unit: 'kg/s', siValue: rho_si * Q_si, siUnit: 'kg/s' },
        { label: 'Perte de charge permanente estimée', symbol: '\\Delta p_{\\text{perm}}', value: permLossPa / 1000, unit: 'kPa', siValue: permLossPa, siUnit: 'Pa', note: `Environ ${(permLossRatio * 100).toFixed(0)} % de $\\Delta p$ (nettement plus élevée qu’un Venturi).` },
      ],
      interpretation: `Pour un diaphragme de rapport $\\beta = ${beta.toFixed(3)}$ et $\\Delta p = ${formatScientific(dp_si)}\\text{ Pa}$, le débit vaut $${formatScientific(Q_out)}\\text{ ${outUnit}}$, avec une perte de pression irréversible estimée à $${formatScientific(permLossPa / 1000)}\\text{ kPa}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 11. Répartition de débit dans deux conduites en parallèle (Colebrook-White)
// ============================================================================
export const MODEL_PARALLEL_PIPES: ModelMetadata = {
  id: 'parallel_pipes_v1',
  name: 'Réseau à deux conduites en parallèle (égalité des pertes de charge)',
  version: '1.0.0',
  formulaLatex:
    'Q_{tot} = Q_1 + Q_2, \\quad \\Delta H_1(Q_1) = \\Delta H_2(Q_2)',
  assumptions: [
    'Nœuds amont et aval communs aux deux branches.',
    'Fluide newtonien incompressible à propriétés constantes ($\\rho$, $\\mu$).',
    'Pertes de charge calculées dans chaque branche par Darcy–Weisbach + Colebrook–White + singularités.',
  ],
  validityDomain: '$Q_{\\text{tot}} \\ge 0$, $D_1, D_2 > 0$, $L_1, L_2 \\ge 0$.',
  numericalMethod: 'Résolution par dichotomie sur $Q_1 \\in [0, Q_{\\text{tot}}]$ (60 itérations, tolérance $< 10^{-9}\\text{ m}^3/\\text{s}$).',
  references: [
    'Çengel & Cimbala — Mécanique des fluides, chap. 8 (Réseaux de conduites)',
    'White, F. M. — Fluid Mechanics, chap. 6 (Pipe Flow Networks)',
  ],
};

export function calculateParallelPipes(params: {
  totalFlow: number | string;
  totalFlowUnit: string;
  density: number | string;
  densityUnit: string;
  viscosity: number | string;
  viscosityUnit: string;
  d1: number | string;
  d1Unit: string;
  l1: number | string;
  l1Unit: string;
  eps1: number | string;
  eps1Unit: string;
  k1: number | string;
  d2: number | string;
  d2Unit: string;
  l2: number | string;
  l2Unit: string;
  eps2: number | string;
  eps2Unit: string;
  k2: number | string;
  gravity?: number;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkQ = validateNumericInput('totalFlow', 'Débit total (Q_tot)', params.totalFlow, { nonNegative: true });
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, { strictlyPositive: true });
  const checkMu = validateNumericInput('viscosity', 'Viscosité dynamique (μ)', params.viscosity, { strictlyPositive: true });
  const checkD1 = validateNumericInput('d1', 'Diamètre branche 1 (D₁)', params.d1, { strictlyPositive: true });
  const checkL1 = validateNumericInput('l1', 'Longueur branche 1 (L₁)', params.l1, { nonNegative: true });
  const checkEps1 = validateNumericInput('eps1', 'Rugosité branche 1 (ε₁)', params.eps1, { nonNegative: true });
  const checkK1 = validateNumericInput('k1', 'Singularités K₁', params.k1 ?? 0, { nonNegative: true });
  const checkD2 = validateNumericInput('d2', 'Diamètre branche 2 (D₂)', params.d2, { strictlyPositive: true });
  const checkL2 = validateNumericInput('l2', 'Longueur branche 2 (L₂)', params.l2, { nonNegative: true });
  const checkEps2 = validateNumericInput('eps2', 'Rugosité branche 2 (ε₂)', params.eps2, { nonNegative: true });
  const checkK2 = validateNumericInput('k2', 'Singularités K₂', params.k2 ?? 0, { nonNegative: true });

  [checkQ, checkRho, checkMu, checkD1, checkL1, checkEps1, checkK1, checkD2, checkL2, checkEps2, checkK2].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const g = params.gravity || DEFAULT_GRAVITY_SI;
  const Qtot_si = toSI(checkQ.value!, params.totalFlowUnit, 'flowRate');
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const mu_si = toSI(checkMu.value!, params.viscosityUnit, 'dynamicViscosity');

  const D1_si = toSI(checkD1.value!, params.d1Unit, 'length');
  const L1_si = toSI(checkL1.value!, params.l1Unit, 'length');
  const eps1_si = toSI(checkEps1.value!, params.eps1Unit, 'roughness');
  const K1 = checkK1.value!;

  const D2_si = toSI(checkD2.value!, params.d2Unit, 'length');
  const L2_si = toSI(checkL2.value!, params.l2Unit, 'length');
  const eps2_si = toSI(checkEps2.value!, params.eps2Unit, 'roughness');
  const K2 = checkK2.value!;

  const branchHeadLoss = (qSi: number, D: number, L: number, eps: number, K: number) => {
    if (qSi <= 0) return { dh: 0, v: 0, re: 0, f: 0 };
    const A = (Math.PI * D * D) / 4;
    const v = qSi / A;
    const re = (rho_si * v * D) / mu_si;
    const { f } = solveFrictionFactor(re, eps / D);
    const dh = (f * (L / D) + K) * ((v * v) / (2 * g));
    return { dh, v, re, f };
  };

  let lo = 0;
  let hi = Qtot_si;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const dh1 = branchHeadLoss(mid, D1_si, L1_si, eps1_si, K1).dh;
    const dh2 = branchHeadLoss(Qtot_si - mid, D2_si, L2_si, eps2_si, K2).dh;
    if (dh1 < dh2) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const Q1_si = (lo + hi) / 2;
  const Q2_si = Qtot_si - Q1_si;
  const b1 = branchHeadLoss(Q1_si, D1_si, L1_si, eps1_si, K1);
  const b2 = branchHeadLoss(Q2_si, D2_si, L2_si, eps2_si, K2);

  const outUnit = params.totalFlowUnit || 'L/s';
  const Q1_out = fromSI(Q1_si, outUnit, 'flowRate');
  const Q2_out = fromSI(Q2_si, outUnit, 'flowRate');
  const frac1 = Qtot_si > 0 ? (Q1_si / Qtot_si) * 100 : 50;

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'parallel_pipes',
      toolTitle: 'Conduites en parallèle',
      model: MODEL_PARALLEL_PIPES,
      inputs: [
        { id: 'totalFlow', label: 'Débit total', symbol: 'Q_{tot}', value: checkQ.value!, unit: outUnit, siValue: Qtot_si, siUnit: 'm³/s' },
        { id: 'd1', label: 'Diamètre 1', symbol: 'D_1', value: checkD1.value!, unit: params.d1Unit, siValue: D1_si, siUnit: 'm' },
        { id: 'l1', label: 'Longueur 1', symbol: 'L_1', value: checkL1.value!, unit: params.l1Unit, siValue: L1_si, siUnit: 'm' },
        { id: 'd2', label: 'Diamètre 2', symbol: 'D_2', value: checkD2.value!, unit: params.d2Unit, siValue: D2_si, siUnit: 'm' },
        { id: 'l2', label: 'Longueur 2', symbol: 'L_2', value: checkL2.value!, unit: params.l2Unit, siValue: L2_si, siUnit: 'm' },
      ],
      steps: [
        {
          title: 'Équilibre des pertes de charge $\\Delta H_1(Q_1) = \\Delta H_2(Q_{\\text{tot}} - Q_1)$',
          formulaLatex: '\\Delta H_1(Q_1) = \\Delta H_2(Q_2) \\quad \\text{et} \\quad Q_1 + Q_2 = Q_{\\text{tot}}',
          resultText: `$Q_1 = ${formatScientific(Q1_out)}\\text{ ${outUnit}}$ (${frac1.toFixed(1)} %) ; $Q_2 = ${formatScientific(Q2_out)}\\text{ ${outUnit}}$`,
        },
        {
          title: 'Vérification de la perte de charge commune entre nœuds',
          resultText: `$\\Delta H_1 = ${formatScientific(b1.dh)}\\text{ m}$ ; $\\Delta H_2 = ${formatScientific(b2.dh)}\\text{ m}$`,
        },
      ],
      primaryResult: {
        label: 'Débit dans la branche 1',
        symbol: 'Q_1',
        value: Q1_out,
        unit: outUnit,
        siValue: Q1_si,
        siUnit: 'm³/s',
        categoryLabel: `${frac1.toFixed(1)} % de $Q_{\\text{tot}}$ · $\\Delta H = ${formatScientific(b1.dh)}\\text{ m}$`,
      },
      secondaryResults: [
        { label: 'Débit dans la branche 2', symbol: 'Q_2', value: Q2_out, unit: outUnit, siValue: Q2_si, siUnit: 'm³/s' },
        { label: 'Perte de charge commune', symbol: '\\Delta H', value: b1.dh, unit: 'm', siValue: b1.dh, siUnit: 'm' },
        { label: 'Vitesse branche 1 / branche 2', symbol: 'v_1 / v_2', value: b1.v, unit: 'm/s', siValue: b1.v, siUnit: 'm/s', note: `$v_2 = ${formatScientific(b2.v)}\\text{ m/s}$` },
        { label: 'Reynolds branche 1 / branche 2', symbol: 'Re_1', value: b1.re, unit: '-', siValue: b1.re, siUnit: '-', note: `$Re_2 = ${formatScientific(b2.re, 0)}$` },
      ],
      interpretation: `Le débit total de $${formatScientific(checkQ.value!)}\\text{ ${outUnit}}$ se répartit en $Q_1 = ${formatScientific(Q1_out)}\\text{ ${outUnit}}$ (${frac1.toFixed(1)} %) et $Q_2 = ${formatScientific(Q2_out)}\\text{ ${outUnit}}$ sous une perte de charge commune de $${formatScientific(b1.dh)}\\text{ m}$.`,
      warnings: [],
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 12. Calculateur de NPSH disponible (NPSHa) et marge de cavitation
// ============================================================================
export const MODEL_NPSHA: ModelMetadata = {
  id: 'npsha_cavitation_v1',
  name: 'NPSH disponible (Net Positive Suction Head) et cavitation',
  version: '1.0.0',
  formulaLatex:
    '\\mathrm{NPSH}_a = \\frac{p_{\\text{atm}} + p_{\\text{rel,asp}} - p_v(T)}{\\rho g} + z_{\\text{asp}} - h_{f,\\text{asp}}',
  assumptions: [
    '$z_{\\text{asp}} > 0$ si la pompe est en charge (réservoir au-dessus de l’axe de pompe), $z_{\\text{asp}} < 0$ si elle est en aspiration.',
    '$h_{f,\\text{asp}} \\ge 0$ regroupe les pertes de charge régulières et singulières sur la ligne d’aspiration.',
    'La marge de sécurité minimale usuelle est $\\mathrm{NPSH}_a \\ge \\mathrm{NPSH}_r + 0{,}5\\text{ m}$.',
  ],
  validityDomain: '$\\rho > 0$, $p_v \\ge 0$, $h_{f,\\text{asp}} \\ge 0$.',
  references: [
    'ISO 9906 — Pompes rotodynamiques : Essais de fonctionnement hydraulique',
    'Karassik, I. J. — Pump Handbook',
  ],
};

export function calculateNpshaTool(params: {
  pAtm: number | string;
  pAtmUnit: string;
  pTankRel: number | string;
  pTankRelUnit: string;
  pVapor: number | string;
  pVaporUnit: string;
  density: number | string;
  densityUnit: string;
  zSuction: number | string;
  zSuctionUnit: string;
  hfSuction: number | string;
  hfSuctionUnit: string;
  npshr?: number | string;
  gravity?: number;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const cPatm = validateNumericInput('pAtm', 'Pression atmosphérique (p_atm)', params.pAtm, { strictlyPositive: true });
  const cPtank = validateNumericInput('pTankRel', 'Pression relative réservoir (p_rel)', params.pTankRel);
  const cPv = validateNumericInput('pVapor', 'Pression de vapeur saturante (p_v)', params.pVapor, { nonNegative: true });
  const cRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, { strictlyPositive: true });
  const cZ = validateNumericInput('zSuction', 'Hauteur géométrique aspiration (z_asp)', params.zSuction);
  const cHf = validateNumericInput('hfSuction', 'Pertes de charge aspiration (h_f,asp)', params.hfSuction, { nonNegative: true });

  [cPatm, cPtank, cPv, cRho, cZ, cHf].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const g = params.gravity || DEFAULT_GRAVITY_SI;
  const pAtmSi = toSI(cPatm.value!, params.pAtmUnit, 'pressure');
  const pRelSi = toSI(cPtank.value!, params.pTankRelUnit, 'pressure');
  const pvSi = toSI(cPv.value!, params.pVaporUnit, 'pressure');
  const rhoSi = toSI(cRho.value!, params.densityUnit, 'density');
  const zSi = toSI(cZ.value!, params.zSuctionUnit, 'length');
  const hfSi = toSI(cHf.value!, params.hfSuctionUnit, 'length');

  const npsha = (pAtmSi + pRelSi - pvSi) / (rhoSi * g) + zSi - hfSi;

  const warnings: string[] = [];
  let categoryLabel = 'Condition d’aspiration positive';
  let marginM: number | null = null;
  if (
    params.npshr !== undefined &&
    (typeof params.npshr !== 'string' || params.npshr.trim() !== '')
  ) {
    const cReq = validateNumericInput('npshr', 'NPSHr constructeur', params.npshr, { nonNegative: true });
    if (cReq.error) {
      return { ok: false, errors: [cReq.error] };
    }
    if (cReq.value !== undefined) {
      marginM = npsha - cReq.value;
      if (marginM < 0) {
        categoryLabel = 'Cavitation certaine ($\\mathrm{NPSH}_a < \\mathrm{NPSH}_r$)';
        warnings.push('$\\mathrm{NPSH}_a$ inférieur au $\\mathrm{NPSH}_r$ constructeur : cavitation immédiate, chute de hauteur et érosion de roue.');
      } else if (marginM < 0.5) {
        categoryLabel = 'Marge insuffisante ($< 0{,}5\\text{ m}$)';
        warnings.push('Marge de cavitation inférieure à $0{,}5\\text{ m}$ : augmentez la charge à l’aspiration ou réduisez les pertes $h_{f,\\text{asp}}$.');
      } else {
        categoryLabel = `Marge satisfaisante ($+${formatScientific(marginM, 2)}\\text{ m}$)`;
      }
    }
  } else if (npsha < 1) {
    warnings.push('$\\mathrm{NPSH}_a$ très faible ($< 1\\text{ m}$) : risque élevé de cavitation selon le $\\mathrm{NPSH}_r$ réel de la pompe.');
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'npsha',
      toolTitle: 'NPSH disponible & Cavitation',
      model: MODEL_NPSHA,
      inputs: [
        { id: 'pAtm', label: 'Pression atmosphérique', symbol: 'p_{\\text{atm}}', value: cPatm.value!, unit: params.pAtmUnit, siValue: pAtmSi, siUnit: 'Pa' },
        { id: 'pTankRel', label: 'Pression relative cuve', symbol: 'p_{\\text{rel}}', value: cPtank.value!, unit: params.pTankRelUnit, siValue: pRelSi, siUnit: 'Pa' },
        { id: 'pVapor', label: 'Pression de vapeur $p_v$', symbol: 'p_v', value: cPv.value!, unit: params.pVaporUnit, siValue: pvSi, siUnit: 'Pa' },
        { id: 'density', label: 'Masse volumique', symbol: '\\rho', value: cRho.value!, unit: params.densityUnit, siValue: rhoSi, siUnit: 'kg/m³' },
        { id: 'zSuction', label: 'Cote aspiration $z_{\\text{asp}}$', symbol: 'z_{\\text{asp}}', value: cZ.value!, unit: params.zSuctionUnit, siValue: zSi, siUnit: 'm' },
        { id: 'hfSuction', label: 'Pertes aspiration $h_{f,\\text{asp}}$', symbol: 'h_{f,\\text{asp}}', value: cHf.value!, unit: params.hfSuctionUnit, siValue: hfSi, siUnit: 'm' },
      ],
      steps: [
        {
          title: 'Hauteur de pression nette au-dessus de la pression de vapeur',
          formulaLatex: 'h_{\\text{net}} = \\frac{p_{\\text{atm}} + p_{\\text{rel}} - p_v}{\\rho g}',
          resultText: `$h_{\\text{net}} = ${formatScientific((pAtmSi + pRelSi - pvSi) / (rhoSi * g))}\\text{ m}$`,
        },
        {
          title: 'Calcul du $\\mathrm{NPSH}_a$ disponible',
          formulaLatex: '\\mathrm{NPSH}_a = h_{\\text{net}} + z_{\\text{asp}} - h_{f,\\text{asp}}',
          resultText: `$\\mathrm{NPSH}_a = ${formatScientific(npsha)}\\text{ m}$`,
        },
      ],
      primaryResult: {
        label: 'NPSH disponible',
        symbol: '\\mathrm{NPSH}_a',
        value: npsha,
        unit: 'm',
        siValue: npsha,
        siUnit: 'm',
        categoryLabel,
      },
      secondaryResults: marginM !== null
        ? [{ label: 'Marge de cavitation ($\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$)', symbol: '\\Delta \\mathrm{NPSH}', value: marginM, unit: 'm', siValue: marginM, siUnit: 'm' }]
        : [],
      interpretation: `Le $\\mathrm{NPSH}_a$ disponible à la bride d’aspiration vaut $${formatScientific(npsha)}\\text{ m}$. ${marginM !== null ? `Comparé au $\\mathrm{NPSH}_r$ fourni, la marge nette est de $${formatScientific(marginM)}\\text{ m}$.` : 'Comparez cette valeur au $\\mathrm{NPSH}_r(Q)$ constructeur au débit de fonctionnement.'}`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}
