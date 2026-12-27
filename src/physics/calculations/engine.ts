import {
  CalculationOutput,
  EngineResult,
  ModelMetadata,
  ValidationIssue,
} from '../types';
import {
  formatScientific,
  fromSI,
  toSI,
  validateNumericInput,
} from '../units/units';

export const DEFAULT_GRAVITY_SI = 9.81;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// 1. Section circulaire : A = pi * D^2 / 4
// ============================================================================
export const MODEL_SECTION: ModelMetadata = {
  id: 'circular_section_v1',
  name: 'Section droite circulaire',
  version: '1.0.0',
  formulaLatex: 'A = \\frac{\\pi D^2}{4}',
  assumptions: [
    'Conduite de section droite parfaitement circulaire.',
    'Écoulement à pleine section (conduite en charge).',
  ],
  validityDomain: 'Diamètre intérieur $D > 0\\text{ m}$.',
  references: ['Çengel & Cimbala, Mécanique des fluides, chap. 5'],
};

export function calculateCircularArea(params: {
  diameter: number | string;
  diameterUnit: string;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const checkD = validateNumericInput('diameter', 'Diamètre intérieur (D)', params.diameter, {
    strictlyPositive: true,
  });
  if (checkD.error) return { ok: false, errors: [checkD.error] };

  const D_val = checkD.value!;
  const D_si = toSI(D_val, params.diameterUnit, 'length');
  const A_si = (Math.PI * D_si * D_si) / 4;
  const P_si = Math.PI * D_si;

  const targetUnit = params.outputUnit || 'm2';
  const A_out = fromSI(A_si, targetUnit, 'area');

  const warnings: string[] = [];
  if (D_si < 1e-4) {
    warnings.push(
      'Diamètre très faible (< 0,1 mm) : à cette échelle microfluidique, les effets de tension superficielle peuvent devenir prépondérants.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'section',
      toolTitle: 'Section circulaire',
      model: MODEL_SECTION,
      inputs: [
        {
          id: 'diameter',
          label: 'Diamètre intérieur',
          symbol: 'D',
          value: D_val,
          unit: params.diameterUnit,
          siValue: D_si,
          siUnit: 'm',
        },
      ],
      steps: [
        {
          title: 'Conversion en unité SI',
          resultText: `$D = ${formatScientific(D_si)}\\text{ m}$`,
        },
        {
          title: 'Application de la formule géométrique',
          formulaLatex: 'A = \\frac{\\pi D^2}{4}',
          substitution: `A = \\frac{\\pi \\times (${formatScientific(D_si)})^2}{4}`,
          resultText: `$A = ${formatScientific(A_si)}\\text{ m}^2$`,
        },
      ],
      primaryResult: {
        label: 'Aire de la section',
        symbol: 'A',
        value: A_out,
        unit: targetUnit === 'm2' ? 'm²' : targetUnit === 'cm2' ? 'cm²' : 'mm²',
        siValue: A_si,
        siUnit: 'm²',
      },
      secondaryResults: [
        {
          label: 'Périmètre mouillé (pleine section)',
          symbol: 'P_m',
          value: P_si,
          unit: 'm',
          siValue: P_si,
          siUnit: 'm',
        },
        {
          label: 'Rayon hydraulique (pleine section)',
          symbol: 'R_h',
          value: D_si / 4,
          unit: 'm',
          siValue: D_si / 4,
          siUnit: 'm',
          note: '$R_h = \\frac{A}{P_m} = \\frac{D}{4}$ pour une conduite circulaire pleine.',
        },
      ],
      interpretation: `Pour un diamètre intérieur de $${formatScientific(D_val)}\\text{ ${params.diameterUnit}}$, l'aire de passage vaut $${formatScientific(A_out)}\\text{ ${targetUnit === 'm2' ? 'm}^2$' : targetUnit === 'cm2' ? 'cm}^2$' : 'mm}^2$'}. Le rayon hydraulique en écoulement en charge est égal au quart du diamètre ($${formatScientific(D_si / 4)}\\text{ m}$).`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 2. Débit volumique et vitesse moyenne : Q = A * v, v = Q / A, Q = V / t
// ============================================================================
export const MODEL_FLOW: ModelMetadata = {
  id: 'flow_continuity_v1',
  name: 'Débit volumique et vitesse moyenne débitante',
  version: '1.0.0',
  formulaLatex: 'Q = A \\cdot v = \\frac{\\pi D^2}{4} v',
  assumptions: [
    'Écoulement stationnaire et incompressible ($\\rho$ uniforme).',
    'Conduite circulaire remplie en totalité (pleine section).',
    '$v$ représente la vitesse moyenne débitante sur la section droite.',
  ],
  validityDomain: '$D > 0$, $Q \\ge 0$ ou $v \\ge 0$.',
  references: ['Comolet, Mécanique expérimentale des fluides, tome 1'],
};

export function calculateFlowAndVelocity(params: {
  mode: 'find_velocity' | 'find_flow' | 'volume_time';
  diameter?: number | string;
  diameterUnit?: string;
  flowRate?: number | string;
  flowRateUnit?: string;
  velocity?: number | string;
  velocityUnit?: string;
  volume?: number | string;
  volumeUnit?: string;
  time?: number | string;
  timeUnit?: string;
  densityKgM3?: number | string;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  let rho = 998.2;
  if (params.densityKgM3 !== undefined) {
    const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.densityKgM3, {
      strictlyPositive: true,
    });
    if (checkRho.error) {
      errors.push(checkRho.error);
    } else {
      rho = checkRho.value!;
    }
  }

  if (params.mode === 'volume_time') {
    const checkV = validateNumericInput('volume', 'Volume mesuré (V)', params.volume ?? '', {
      nonNegative: true,
    });
    const checkT = validateNumericInput('time', 'Durée (t)', params.time ?? '', {
      strictlyPositive: true,
    });
    if (checkV.error) errors.push(checkV.error);
    if (checkT.error) errors.push(checkT.error);
    if (errors.length > 0) return { ok: false, errors };

    const V_si = toSI(checkV.value!, params.volumeUnit || 'L', 'volume');
    const t_si = toSI(checkT.value!, params.timeUnit || 's', 'time');
    const Q_si = V_si / t_si;
    const outUnit = params.outputUnit || 'L/s';
    const Q_out = fromSI(Q_si, outUnit, 'flowRate');

    return {
      ok: true,
      data: {
        id: makeId('calc'),
        toolId: 'flow',
        toolTitle: 'Débit volumique (jaugeage)',
        model: {
          ...MODEL_FLOW,
          formulaLatex: 'Q = \\frac{V}{t}',
        },
        inputs: [
          {
            id: 'volume',
            label: 'Volume recueilli',
            symbol: 'V',
            value: checkV.value!,
            unit: params.volumeUnit || 'L',
            siValue: V_si,
            siUnit: 'm³',
          },
          {
            id: 'time',
            label: 'Durée de mesure',
            symbol: 't',
            value: checkT.value!,
            unit: params.timeUnit || 's',
            siValue: t_si,
            siUnit: 's',
          },
        ],
        steps: [
          {
            title: 'Conversion en unités SI',
            resultText: `$V = ${formatScientific(V_si)}\\text{ m}^3$ ; $t = ${formatScientific(t_si)}\\text{ s}$`,
          },
          {
            title: 'Calcul du débit moyen',
            formulaLatex: 'Q = \\frac{V}{t}',
            substitution: `Q = \\frac{${formatScientific(V_si)}}{${formatScientific(t_si)}}`,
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
        },
        secondaryResults: [
          {
            label: 'Débit massique estimé',
            symbol: '\\dot{m}',
            value: rho * Q_si,
            unit: 'kg/s',
            siValue: rho * Q_si,
            siUnit: 'kg/s',
            note: `Calculé avec $\\rho = ${formatScientific(rho)}\\text{ kg/m}^3$.`,
          },
        ],
        interpretation: `Un volume de $${formatScientific(checkV.value!)}\\text{ ${params.volumeUnit || 'L'}}$ écoulé en $${formatScientific(checkT.value!)}\\text{ ${params.timeUnit || 's'}}$ correspond à un débit volumique moyen de $${formatScientific(Q_out)}\\text{ ${outUnit}}$.`,
        warnings: [],
        timestamp: new Date().toISOString(),
      },
    };
  }

  const checkD = validateNumericInput('diameter', 'Diamètre intérieur (D)', params.diameter ?? '', {
    strictlyPositive: true,
  });
  if (checkD.error) errors.push(checkD.error);

  if (params.mode === 'find_velocity') {
    const checkQ = validateNumericInput('flowRate', 'Débit volumique (Q)', params.flowRate ?? '', {
      nonNegative: true,
    });
    if (checkQ.error) errors.push(checkQ.error);
    if (errors.length > 0) return { ok: false, errors };

    const D_si = toSI(checkD.value!, params.diameterUnit || 'mm', 'length');
    const Q_si = toSI(checkQ.value!, params.flowRateUnit || 'L/s', 'flowRate');
    const A_si = (Math.PI * D_si * D_si) / 4;
    const v_si = Q_si / A_si;
    const outUnit = params.outputUnit || 'm/s';
    const v_out = fromSI(v_si, outUnit, 'velocity');

    const warnings: string[] = [];
    if (v_si > 10) {
      warnings.push(
        'Vitesse élevée (> 10 m/s) pour un liquide en conduite : risque accru de pertes de charge importantes, bruit et érosion.'
      );
    }

    return {
      ok: true,
      data: {
        id: makeId('calc'),
        toolId: 'flow',
        toolTitle: 'Vitesse moyenne débitante',
        model: {
          ...MODEL_FLOW,
          formulaLatex: 'v = \\frac{Q}{A} = \\frac{4Q}{\\pi D^2}',
        },
        inputs: [
          {
            id: 'diameter',
            label: 'Diamètre intérieur',
            symbol: 'D',
            value: checkD.value!,
            unit: params.diameterUnit || 'mm',
            siValue: D_si,
            siUnit: 'm',
          },
          {
            id: 'flowRate',
            label: 'Débit volumique',
            symbol: 'Q',
            value: checkQ.value!,
            unit: params.flowRateUnit || 'L/s',
            siValue: Q_si,
            siUnit: 'm³/s',
          },
        ],
        steps: [
          {
            title: 'Calcul de la section de passage',
            formulaLatex: 'A = \\frac{\\pi D^2}{4}',
            substitution: `A = \\frac{\\pi \\times (${formatScientific(D_si)})^2}{4}`,
            resultText: `$A = ${formatScientific(A_si)}\\text{ m}^2$`,
          },
          {
            title: 'Calcul de la vitesse moyenne',
            formulaLatex: 'v = \\frac{Q}{A}',
            substitution: `v = \\frac{${formatScientific(Q_si)}}{${formatScientific(A_si)}}`,
            resultText: `$v = ${formatScientific(v_si)}\\text{ m/s}$`,
          },
        ],
        primaryResult: {
          label: 'Vitesse moyenne',
          symbol: 'v',
          value: v_out,
          unit: outUnit,
          siValue: v_si,
          siUnit: 'm/s',
        },
        secondaryResults: [
          {
            label: 'Section droite',
            symbol: 'A',
            value: A_si,
            unit: 'm²',
            siValue: A_si,
            siUnit: 'm²',
          },
          {
            label: 'Débit massique',
            symbol: '\\dot{m}',
            value: rho * Q_si,
            unit: 'kg/s',
            siValue: rho * Q_si,
            siUnit: 'kg/s',
          },
        ],
        interpretation: `Dans une conduite de diamètre $${formatScientific(checkD.value!)}\\text{ ${params.diameterUnit || 'mm'}}$ (section $${formatScientific(A_si)}\\text{ m}^2$), un débit de $${formatScientific(checkQ.value!)}\\text{ ${params.flowRateUnit || 'L/s'}}$ produit une vitesse moyenne de $${formatScientific(v_out)}\\text{ ${outUnit}}$.`,
        warnings,
        timestamp: new Date().toISOString(),
      },
    };
  }

  // find_flow
  const checkV = validateNumericInput('velocity', 'Vitesse moyenne (v)', params.velocity ?? '', {
    nonNegative: true,
  });
  if (checkV.error) errors.push(checkV.error);
  if (errors.length > 0) return { ok: false, errors };

  const D_si = toSI(checkD.value!, params.diameterUnit || 'mm', 'length');
  const v_si = toSI(checkV.value!, params.velocityUnit || 'm/s', 'velocity');
  const A_si = (Math.PI * D_si * D_si) / 4;
  const Q_si = A_si * v_si;
  const outUnit = params.outputUnit || 'L/s';
  const Q_out = fromSI(Q_si, outUnit, 'flowRate');

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'flow',
      toolTitle: 'Débit volumique',
      model: MODEL_FLOW,
      inputs: [
        {
          id: 'diameter',
          label: 'Diamètre intérieur',
          symbol: 'D',
          value: checkD.value!,
          unit: params.diameterUnit || 'mm',
          siValue: D_si,
          siUnit: 'm',
        },
        {
          id: 'velocity',
          label: 'Vitesse moyenne',
          symbol: 'v',
          value: checkV.value!,
          unit: params.velocityUnit || 'm/s',
          siValue: v_si,
          siUnit: 'm/s',
        },
      ],
      steps: [
        {
          title: 'Calcul de la section de passage',
          formulaLatex: 'A = \\frac{\\pi D^2}{4}',
          resultText: `$A = ${formatScientific(A_si)}\\text{ m}^2$`,
        },
        {
          title: 'Calcul du débit volumique',
          formulaLatex: 'Q = A \\cdot v',
          substitution: `Q = ${formatScientific(A_si)} \\times ${formatScientific(v_si)}`,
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
      },
      secondaryResults: [
        {
          label: 'Débit en m³/h',
          symbol: 'Q',
          value: fromSI(Q_si, 'm3/h', 'flowRate'),
          unit: 'm³/h',
          siValue: Q_si,
          siUnit: 'm³/s',
        },
        {
          label: 'Section droite',
          symbol: 'A',
          value: A_si,
          unit: 'm²',
          siValue: A_si,
          siUnit: 'm²',
        },
      ],
      interpretation: `À la vitesse moyenne de $${formatScientific(checkV.value!)}\\text{ ${params.velocityUnit || 'm/s'}}$ dans un tube de $${formatScientific(checkD.value!)}\\text{ ${params.diameterUnit || 'mm'}}$, le débit volumique atteint $${formatScientific(Q_out)}\\text{ ${outUnit}}$.`,
      warnings: [],
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 3. Masse volumique : rho = m / V
// ============================================================================
export const MODEL_DENSITY: ModelMetadata = {
  id: 'density_v1',
  name: 'Masse volumique et densité relative',
  version: '1.0.0',
  formulaLatex: '\\rho = \\frac{m}{V}',
  assumptions: [
    'Milieu homogène à température et pression constantes.',
    'Référence pour la densité relative $d$ : eau pure à $4\\text{ °C}$ ($1\\,000\\text{ kg/m}^3$).',
  ],
  validityDomain: '$m \\ge 0$, $V > 0$.',
  references: ['Norme ISO 80000-4 (Mécanique)'],
};

export function calculateDensity(params: {
  mass: number | string;
  massUnit: string;
  volume: number | string;
  volumeUnit: string;
  gravity?: number;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkM = validateNumericInput('mass', 'Masse (m)', params.mass, { nonNegative: true });
  const checkV = validateNumericInput('volume', 'Volume (V)', params.volume, { strictlyPositive: true });
  if (checkM.error) errors.push(checkM.error);
  if (checkV.error) errors.push(checkV.error);
  if (errors.length > 0) return { ok: false, errors };

  const g = params.gravity || DEFAULT_GRAVITY_SI;
  const m_si = toSI(checkM.value!, params.massUnit, 'mass');
  const V_si = toSI(checkV.value!, params.volumeUnit, 'volume');
  const rho_si = m_si / V_si;
  const outUnit = params.outputUnit || 'kg/m3';
  const rho_out = fromSI(rho_si, outUnit, 'density');
  const specificGravity = rho_si / 1000;
  const specificWeight = rho_si * g;

  const warnings: string[] = [];
  if (rho_si > 23000) {
    warnings.push(
      'Masse volumique supérieure à celle des éléments les plus denses connus (~22 600 kg/m³) : vérifiez vos unités.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'density',
      toolTitle: 'Masse volumique',
      model: MODEL_DENSITY,
      inputs: [
        {
          id: 'mass',
          label: 'Masse',
          symbol: 'm',
          value: checkM.value!,
          unit: params.massUnit,
          siValue: m_si,
          siUnit: 'kg',
        },
        {
          id: 'volume',
          label: 'Volume',
          symbol: 'V',
          value: checkV.value!,
          unit: params.volumeUnit,
          siValue: V_si,
          siUnit: 'm³',
        },
      ],
      steps: [
        {
          title: 'Conversion en unités SI',
          resultText: `$m = ${formatScientific(m_si)}\\text{ kg}$ ; $V = ${formatScientific(V_si)}\\text{ m}^3$`,
        },
        {
          title: 'Calcul de la masse volumique',
          formulaLatex: '\\rho = \\frac{m}{V}',
          substitution: `\\rho = \\frac{${formatScientific(m_si)}}{${formatScientific(V_si)}}`,
          resultText: `$\\rho = ${formatScientific(rho_si)}\\text{ kg/m}^3$`,
        },
      ],
      primaryResult: {
        label: 'Masse volumique',
        symbol: '\\rho',
        value: rho_out,
        unit: outUnit === 'kg/m3' ? 'kg/m³' : outUnit === 'g/cm3' ? 'g/cm³' : 'kg/L',
        siValue: rho_si,
        siUnit: 'kg/m³',
      },
      secondaryResults: [
        {
          label: 'Densité relative (par rapport à l’eau)',
          symbol: 'd',
          value: specificGravity,
          unit: '-',
          siValue: specificGravity,
          siUnit: '-',
        },
        {
          label: 'Poids volumique ($\\gamma = \\rho g$)',
          symbol: '\\gamma',
          value: specificWeight,
          unit: 'N/m³',
          siValue: specificWeight,
          siUnit: 'N/m³',
        },
      ],
      interpretation: `La masse volumique obtenue est de $${formatScientific(rho_si)}\\text{ kg/m}^3$ (densité relative $d = ${formatScientific(specificGravity)}$). ${specificGravity < 1 ? 'Ce fluide est moins dense que l’eau pure.' : specificGravity > 1 ? 'Ce fluide est plus dense que l’eau pure.' : 'Masse volumique identique à celle de l’eau de référence.'}`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 4. Pression hydrostatique : p = p0 + rho * g * h
// ============================================================================
export const MODEL_HYDROSTATICS: ModelMetadata = {
  id: 'hydrostatics_v1',
  name: 'Loi fondamentale de l’hydrostatique',
  version: '1.0.0',
  formulaLatex: 'p(h) = p_0 + \\rho g h',
  assumptions: [
    'Fluide au repos (aucune contrainte de cisaillement).',
    'Fluide incompressible (masse volumique $\\rho$ constante avec la profondeur).',
    'Champ de pesanteur uniforme $g$ dirigé verticalement vers le bas.',
  ],
  validityDomain: 'Fluides incompressibles au repos ; $h \\ge 0$ vers le bas depuis la surface de référence.',
  references: ['Çengel & Cimbala, chap. 3 : Statique des fluides'],
};

export function calculateHydrostaticPressure(params: {
  p0: number | string;
  p0Unit: string;
  density: number | string;
  densityUnit: string;
  depth: number | string;
  depthUnit: string;
  gravity?: number;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkP0 = validateNumericInput('p0', 'Pression de référence (p₀)', params.p0, {
    nonNegative: true,
  });
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, {
    strictlyPositive: true,
  });
  const checkH = validateNumericInput('depth', 'Profondeur (h)', params.depth, {
    nonNegative: true,
  });
  if (checkP0.error) errors.push(checkP0.error);
  if (checkRho.error) errors.push(checkRho.error);
  if (checkH.error) errors.push(checkH.error);
  if (errors.length > 0) return { ok: false, errors };

  const g = params.gravity || DEFAULT_GRAVITY_SI;
  const p0_si = toSI(checkP0.value!, params.p0Unit, 'pressure');
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const h_si = toSI(checkH.value!, params.depthUnit, 'length');

  const deltaP_si = rho_si * g * h_si;
  const p_si = p0_si + deltaP_si;

  const outUnit = params.outputUnit || 'kPa';
  const p_out = fromSI(p_si, outUnit, 'pressure');
  const deltaP_out = fromSI(deltaP_si, outUnit, 'pressure');
  const waterColumnMeters = fromSI(deltaP_si, 'mCE', 'pressure');

  const warnings: string[] = [];
  if (rho_si < 10 && h_si > 100) {
    warnings.push(
      'Fluide peu dense (gaz) sur grande hauteur : l’hypothèse d’incompressibilité (ρ constante) peut devenir inexacte.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'hydrostatics',
      toolTitle: 'Pression hydrostatique',
      model: MODEL_HYDROSTATICS,
      inputs: [
        {
          id: 'p0',
          label: 'Pression de référence en surface',
          symbol: 'p_0',
          value: checkP0.value!,
          unit: params.p0Unit,
          siValue: p0_si,
          siUnit: 'Pa',
        },
        {
          id: 'density',
          label: 'Masse volumique',
          symbol: '\\rho',
          value: checkRho.value!,
          unit: params.densityUnit,
          siValue: rho_si,
          siUnit: 'kg/m³',
        },
        {
          id: 'depth',
          label: 'Profondeur',
          symbol: 'h',
          value: checkH.value!,
          unit: params.depthUnit,
          siValue: h_si,
          siUnit: 'm',
        },
      ],
      steps: [
        {
          title: 'Conversion en unités SI',
          resultText: `$p_0 = ${formatScientific(p0_si)}\\text{ Pa}$ ; $\\rho = ${formatScientific(rho_si)}\\text{ kg/m}^3$ ; $h = ${formatScientific(h_si)}\\text{ m}$ ; $g = ${g}\\text{ m/s}^2$`,
        },
        {
          title: 'Calcul de la surpression hydrostatique (pression relative)',
          formulaLatex: '\\Delta p = \\rho g h',
          substitution: `\\Delta p = ${formatScientific(rho_si)} \\times ${g} \\times ${formatScientific(h_si)}`,
          resultText: `$\\Delta p = ${formatScientific(deltaP_si)}\\text{ Pa}$`,
        },
        {
          title: 'Calcul de la pression totale absolue',
          formulaLatex: 'p = p_0 + \\Delta p',
          substitution: `p = ${formatScientific(p0_si)} + ${formatScientific(deltaP_si)}`,
          resultText: `$p = ${formatScientific(p_si)}\\text{ Pa}$`,
        },
      ],
      primaryResult: {
        label: 'Pression totale',
        symbol: 'p',
        value: p_out,
        unit: outUnit,
        siValue: p_si,
        siUnit: 'Pa',
      },
      secondaryResults: [
        {
          label: 'Pression relative (manométrique)',
          symbol: '\\Delta p',
          value: deltaP_out,
          unit: outUnit,
          siValue: deltaP_si,
          siUnit: 'Pa',
        },
        {
          label: 'Équivalent en mètre de colonne d’eau (mCE)',
          symbol: 'h_{\\text{eau}}',
          value: waterColumnMeters,
          unit: 'mCE',
          siValue: waterColumnMeters,
          siUnit: 'm',
        },
      ],
      interpretation: `À $${formatScientific(h_si)}\\text{ m}$ de profondeur dans un fluide de masse volumique $${formatScientific(rho_si)}\\text{ kg/m}^3$, la colonne de fluide ajoute $${formatScientific(deltaP_out)}\\text{ ${outUnit}}$ à la pression de surface, soit une pression totale de $${formatScientific(p_out)}\\text{ ${outUnit}}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 5. Nombre de Reynolds : Re = rho * v * D / mu
// ============================================================================
export const MODEL_REYNOLDS: ModelMetadata = {
  id: 'reynolds_pipe_v1',
  name: 'Nombre de Reynolds en conduite circulaire',
  version: '1.0.0',
  formulaLatex: 'Re = \\frac{\\rho v D}{\\mu} = \\frac{v D}{\\nu}',
  assumptions: [
    'Fluide newtonien à viscosité dynamique $\\mu$ constante.',
    'Conduite circulaire rectiligne en charge.',
    'Longueur caractéristique prise égale au diamètre intérieur $D$.',
  ],
  validityDomain: '$D > 0$, $\\mu > 0$, $\\rho > 0$, $v \\ge 0$.',
  references: [
    'Osborne Reynolds (1883)',
    'Çengel & Cimbala, chap. 8 : Écoulements internes',
  ],
};

export function classifyReynoldsRegime(re: number): {
  regime: 'laminaire' | 'transition' | 'turbulent';
  label: string;
  description: string;
} {
  if (re < 2300) {
    return {
      regime: 'laminaire',
      label: 'Régime généralement laminaire ($Re < 2\\,300$)',
      description:
        'Les forces visqueuses dominent les forces d’inertie : les filets fluides restent ordonnés et parallèles sans mélange transversal macroscopique.',
    };
  }
  if (re <= 4000) {
    return {
      regime: 'transition',
      label: 'Zone de transition ($2\\,300 \\le Re \\le 4\\,000$)',
      description:
        'L’écoulement alterne de manière intermittente entre bouffées turbulentes et comportement laminaire ; très sensible aux perturbations amont et à la rugosité.',
    };
  }
  return {
    regime: 'turbulent',
    label: 'Régime généralement turbulent ($Re > 4\\,000$)',
    description:
      'Les forces d’inertie dominent : présence de tourbillons tridimensionnels aléatoires qui homogénéisent la vitesse moyenne mais augmentent les pertes de charge.',
  };
}

export function calculateReynolds(params: {
  density: number | string;
  densityUnit: string;
  velocity: number | string;
  velocityUnit: string;
  diameter: number | string;
  diameterUnit: string;
  viscosity: number | string;
  viscosityUnit: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, {
    strictlyPositive: true,
  });
  const checkV = validateNumericInput('velocity', 'Vitesse moyenne (v)', params.velocity, {
    nonNegative: true,
  });
  const checkD = validateNumericInput('diameter', 'Diamètre intérieur (D)', params.diameter, {
    strictlyPositive: true,
  });
  const checkMu = validateNumericInput('viscosity', 'Viscosité dynamique (μ)', params.viscosity, {
    strictlyPositive: true,
  });

  if (checkRho.error) errors.push(checkRho.error);
  if (checkV.error) errors.push(checkV.error);
  if (checkD.error) errors.push(checkD.error);
  if (checkMu.error) errors.push(checkMu.error);
  if (errors.length > 0) return { ok: false, errors };

  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const v_si = toSI(checkV.value!, params.velocityUnit, 'velocity');
  const D_si = toSI(checkD.value!, params.diameterUnit, 'length');
  const mu_si = toSI(checkMu.value!, params.viscosityUnit, 'dynamicViscosity');

  const nu_si = mu_si / rho_si;
  const re = (rho_si * v_si * D_si) / mu_si;
  const regimeInfo = classifyReynoldsRegime(re);

  const warnings: string[] = [
    'Repère pédagogique : les seuils 2 300 et 4 000 sont des ordres de grandeur usuels pour une conduite circulaire lisse, et non des frontières universelles absolues.',
  ];
  if (re >= 2300 && re <= 4000) {
    warnings.push(
      'Zone de transition instable : le régime réel dépend fortement des vibrations, de la géométrie d’entrée et de l’état de surface.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'reynolds',
      toolTitle: 'Nombre de Reynolds',
      model: MODEL_REYNOLDS,
      inputs: [
        {
          id: 'density',
          label: 'Masse volumique',
          symbol: '\\rho',
          value: checkRho.value!,
          unit: params.densityUnit,
          siValue: rho_si,
          siUnit: 'kg/m³',
        },
        {
          id: 'velocity',
          label: 'Vitesse moyenne',
          symbol: 'v',
          value: checkV.value!,
          unit: params.velocityUnit,
          siValue: v_si,
          siUnit: 'm/s',
        },
        {
          id: 'diameter',
          label: 'Diamètre intérieur',
          symbol: 'D',
          value: checkD.value!,
          unit: params.diameterUnit,
          siValue: D_si,
          siUnit: 'm',
        },
        {
          id: 'viscosity',
          label: 'Viscosité dynamique',
          symbol: '\\mu',
          value: checkMu.value!,
          unit: params.viscosityUnit,
          siValue: mu_si,
          siUnit: 'Pa·s',
        },
      ],
      steps: [
        {
          title: 'Conversion en unités SI',
          resultText: `$\\rho = ${formatScientific(rho_si)}\\text{ kg/m}^3$ ; $v = ${formatScientific(v_si)}\\text{ m/s}$ ; $D = ${formatScientific(D_si)}\\text{ m}$ ; $\\mu = ${formatScientific(mu_si)}\\text{ Pa}\\cdot\\text{s}$`,
        },
        {
          title: 'Calcul de la viscosité cinématique',
          formulaLatex: '\\nu = \\frac{\\mu}{\\rho}',
          resultText: `$\\nu = ${formatScientific(nu_si)}\\text{ m}^2/\\text{s}$`,
        },
        {
          title: 'Calcul du nombre de Reynolds',
          formulaLatex: 'Re = \\frac{\\rho v D}{\\mu}',
          substitution: `Re = \\frac{${formatScientific(rho_si)} \\times ${formatScientific(v_si)} \\times ${formatScientific(D_si)}}{${formatScientific(mu_si)}}`,
          resultText: `$Re = ${formatScientific(re, 1)}$ (sans dimension)`,
        },
      ],
      primaryResult: {
        label: 'Nombre de Reynolds',
        symbol: 'Re',
        value: re,
        unit: '-',
        siValue: re,
        siUnit: '-',
        categoryLabel: regimeInfo.label,
      },
      secondaryResults: [
        {
          label: 'Viscosité cinématique',
          symbol: '\\nu',
          value: nu_si,
          unit: 'm²/s',
          siValue: nu_si,
          siUnit: 'm²/s',
        },
        {
          label: 'Vitesse critique laminaire ($Re = 2\\,300$)',
          symbol: 'v_{\\text{crit}}',
          value: (2300 * mu_si) / (rho_si * D_si),
          unit: 'm/s',
          siValue: (2300 * mu_si) / (rho_si * D_si),
          siUnit: 'm/s',
        },
      ],
      interpretation: `${regimeInfo.label}. ${regimeInfo.description}`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 6. Théorème de Bernoulli (avec ou sans perte de charge Delta H)
// ============================================================================
export const MODEL_BERNOULLI: ModelMetadata = {
  id: 'bernoulli_1d_v1',
  name: 'Théorème de Bernoulli le long d’une ligne de courant',
  version: '1.0.0',
  formulaLatex:
    '\\frac{p_1}{\\rho g} + \\frac{v_1^2}{2g} + z_1 = \\frac{p_2}{\\rho g} + \\frac{v_2^2}{2g} + z_2 + \\Delta H',
  assumptions: [
    'Fluide incompressible ($\\rho$ constante) et écoulement stationnaire.',
    'Écoulement unidimensionnel moyen entre les sections $(1)$ et $(2)$ sans apport de travail mécanique.',
    'Si $\\Delta H = 0$, le fluide est supposé parfait (non visqueux).',
  ],
  validityDomain: '$\\rho > 0$, $D_1 > 0$, $D_2 > 0$, $Q \\ge 0$, $\\Delta H \\ge 0$.',
  references: ['Daniel Bernoulli, Hydrodynamica (1738)', 'Çengel & Cimbala, chap. 5'],
};

export function calculateBernoulli(params: {
  density: number | string;
  densityUnit: string;
  flowRate: number | string;
  flowRateUnit: string;
  d1: number | string;
  d1Unit: string;
  z1: number | string;
  z1Unit: string;
  p1: number | string;
  p1Unit: string;
  d2: number | string;
  d2Unit: string;
  z2: number | string;
  z2Unit: string;
  headLoss?: number | string;
  headLossUnit?: string;
  gravity?: number;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, {
    strictlyPositive: true,
  });
  const checkQ = validateNumericInput('flowRate', 'Débit volumique (Q)', params.flowRate, {
    nonNegative: true,
  });
  const checkD1 = validateNumericInput('d1', 'Diamètre section 1 (D₁)', params.d1, {
    strictlyPositive: true,
  });
  const checkZ1 = validateNumericInput('z1', 'Altitude section 1 (z₁)', params.z1);
  const checkP1 = validateNumericInput('p1', 'Pression section 1 (p₁)', params.p1, {
    nonNegative: true,
  });
  const checkD2 = validateNumericInput('d2', 'Diamètre section 2 (D₂)', params.d2, {
    strictlyPositive: true,
  });
  const checkZ2 = validateNumericInput('z2', 'Altitude section 2 (z₂)', params.z2);
  const checkDH = validateNumericInput('headLoss', 'Perte de charge (ΔH)', params.headLoss ?? 0, {
    nonNegative: true,
  });

  [checkRho, checkQ, checkD1, checkZ1, checkP1, checkD2, checkZ2, checkDH].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const g = params.gravity || DEFAULT_GRAVITY_SI;
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const Q_si = toSI(checkQ.value!, params.flowRateUnit, 'flowRate');
  const D1_si = toSI(checkD1.value!, params.d1Unit, 'length');
  const z1_si = toSI(checkZ1.value!, params.z1Unit, 'length');
  const p1_si = toSI(checkP1.value!, params.p1Unit, 'pressure');
  const D2_si = toSI(checkD2.value!, params.d2Unit, 'length');
  const z2_si = toSI(checkZ2.value!, params.z2Unit, 'length');
  const dH_si = toSI(checkDH.value!, params.headLossUnit || 'm', 'length');

  const A1 = (Math.PI * D1_si * D1_si) / 4;
  const A2 = (Math.PI * D2_si * D2_si) / 4;
  const v1 = Q_si / A1;
  const v2 = Q_si / A2;

  const hP1 = p1_si / (rho_si * g);
  const hV1 = (v1 * v1) / (2 * g);
  const H1 = hP1 + hV1 + z1_si;

  const hV2 = (v2 * v2) / (2 * g);
  const H2 = H1 - dH_si;
  const hP2 = H2 - hV2 - z2_si;
  const p2_si = hP2 * rho_si * g;

  const outUnit = params.outputUnit || 'kPa';
  const p2_out = fromSI(p2_si, outUnit, 'pressure');

  const warnings: string[] = [];
  if (p2_si < 0) {
    warnings.push(
      'La pression absolue calculée en section 2 est négative : physiquement impossible pour un liquide (apparition de cavitation ou rupture de veine fluide avant d’atteindre ces conditions).'
    );
  } else if (p2_si < 2500) {
    warnings.push(
      'Pression très basse en section 2 (< 2,5 kPa) : risque de cavitation si le fluide est de l’eau à température ambiante.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'bernoulli',
      toolTitle: 'Théorème de Bernoulli',
      model: MODEL_BERNOULLI,
      inputs: [
        { id: 'density', label: 'Masse volumique', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rho_si, siUnit: 'kg/m³' },
        { id: 'flowRate', label: 'Débit volumique', symbol: 'Q', value: checkQ.value!, unit: params.flowRateUnit, siValue: Q_si, siUnit: 'm³/s' },
        { id: 'd1', label: 'Diamètre 1', symbol: 'D_1', value: checkD1.value!, unit: params.d1Unit, siValue: D1_si, siUnit: 'm' },
        { id: 'p1', label: 'Pression 1', symbol: 'p_1', value: checkP1.value!, unit: params.p1Unit, siValue: p1_si, siUnit: 'Pa' },
        { id: 'z1', label: 'Altitude 1', symbol: 'z_1', value: checkZ1.value!, unit: params.z1Unit, siValue: z1_si, siUnit: 'm' },
        { id: 'd2', label: 'Diamètre 2', symbol: 'D_2', value: checkD2.value!, unit: params.d2Unit, siValue: D2_si, siUnit: 'm' },
        { id: 'z2', label: 'Altitude 2', symbol: 'z_2', value: checkZ2.value!, unit: params.z2Unit, siValue: z2_si, siUnit: 'm' },
        { id: 'headLoss', label: 'Perte de charge', symbol: '\\Delta H', value: checkDH.value!, unit: params.headLossUnit || 'm', siValue: dH_si, siUnit: 'm' },
      ],
      steps: [
        {
          title: 'Continuité : vitesses aux sections $(1)$ et $(2)$',
          formulaLatex: 'v_i = \\frac{4Q}{\\pi D_i^2}',
          resultText: `$v_1 = ${formatScientific(v1)}\\text{ m/s}$ ; $v_2 = ${formatScientific(v2)}\\text{ m/s}$`,
        },
        {
          title: 'Charge totale à la section $(1)$',
          formulaLatex: 'H_1 = \\frac{p_1}{\\rho g} + \\frac{v_1^2}{2g} + z_1',
          substitution: `H_1 = ${formatScientific(hP1)} + ${formatScientific(hV1)} + ${formatScientific(z1_si)}`,
          resultText: `$H_1 = ${formatScientific(H1)}\\text{ m}$`,
        },
        {
          title: 'Bilan d’énergie mécanique et pression en $(2)$',
          formulaLatex: 'p_2 = \\rho g \\left(H_1 - \\Delta H - \\frac{v_2^2}{2g} - z_2\\right)',
          resultText: `$p_2 = ${formatScientific(p2_si)}\\text{ Pa}$`,
        },
      ],
      primaryResult: {
        label: 'Pression en section 2',
        symbol: 'p_2',
        value: p2_out,
        unit: outUnit,
        siValue: p2_si,
        siUnit: 'Pa',
      },
      secondaryResults: [
        { label: 'Vitesse en section 1', symbol: 'v_1', value: v1, unit: 'm/s', siValue: v1, siUnit: 'm/s' },
        { label: 'Vitesse en section 2', symbol: 'v_2', value: v2, unit: 'm/s', siValue: v2, siUnit: 'm/s' },
        { label: 'Charge totale $H_1$', symbol: 'H_1', value: H1, unit: 'm', siValue: H1, siUnit: 'm' },
        { label: 'Charge totale $H_2$', symbol: 'H_2', value: H2, unit: 'm', siValue: H2, siUnit: 'm' },
      ],
      interpretation: `En passant d’un diamètre de $${formatScientific(D1_si)}\\text{ m}$ à $${formatScientific(D2_si)}\\text{ m}$ et d’une altitude de $${formatScientific(z1_si)}\\text{ m}$ à $${formatScientific(z2_si)}\\text{ m}$, la vitesse passe de $${formatScientific(v1)}\\text{ m/s}$ à $${formatScientific(v2)}\\text{ m/s}$, conduisant à une pression $p_2 = ${formatScientific(p2_out)}\\text{ ${outUnit}}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 7. Facteur de frottement (Poiseuille / Colebrook-White) & Pertes de charge
// ============================================================================
export function solveFrictionFactor(
  re: number,
  relativeRoughness: number
): {
  f: number;
  method: string;
  regime: 'laminaire' | 'transition' | 'turbulent';
} {
  if (re <= 0) {
    return { f: 0, method: 'Débit nul ($f = 0$)', regime: 'laminaire' };
  }
  if (re < 2300) {
    return {
      f: 64 / re,
      method: 'Loi de Hagen–Poiseuille ($f = 64/Re$)',
      regime: 'laminaire',
    };
  }

  // Colebrook-White solver (valid for turbulent; used with blend in transition)
  const epsOverD = Math.max(0, relativeRoughness);
  const solveColebrook = (r: number): number => {
    // Swamee-Jain explicit initial guess
    let f =
      0.25 /
      Math.pow(Math.log10(epsOverD / 3.7 + 5.74 / Math.pow(r, 0.9)), 2);
    for (let i = 0; i < 30; i++) {
      const sqrtF = Math.sqrt(f);
      const rhs = -2 * Math.log10(epsOverD / 3.7 + 2.51 / (r * sqrtF));
      const fNext = 1 / (rhs * rhs);
      if (Math.abs(fNext - f) < 1e-11) {
        return fNext;
      }
      f = fNext;
    }
    return f;
  };

  if (re <= 4000) {
    const fLam = 64 / 2300;
    const fTurb = solveColebrook(4000);
    const alpha = (re - 2300) / (4000 - 2300);
    return {
      f: fLam + alpha * (fTurb - fLam),
      method: 'Interpolation pédagogique entre Poiseuille ($Re = 2\\,300$) et Colebrook–White ($Re = 4\\,000$)',
      regime: 'transition',
    };
  }

  return {
    f: solveColebrook(re),
    method: 'Résolution itérative de Colebrook–White (tolérance $10^{-11}$)',
    regime: 'turbulent',
  };
}

export const MODEL_HEAD_LOSS: ModelMetadata = {
  id: 'darcy_weisbach_colebrook_v1',
  name: 'Pertes de charge Darcy-Weisbach & Pertes singulières',
  version: '1.0.0',
  formulaLatex:
    'h_f = f \\frac{L}{D} \\frac{v^2}{2g}, \\quad h_s = K \\frac{v^2}{2g}, \\quad \\Delta H = h_f + h_s',
  assumptions: [
    'Conduite circulaire rectiligne de longueur $L$ et de rugosité absolue $\\varepsilon$ uniforme.',
    'Écoulement stationnaire et incompressible en charge.',
    'Régime laminaire : $f = 64/Re$ ; régime turbulent : équation implicite de Colebrook–White.',
  ],
  validityDomain: '$D > 0$, $L \\ge 0$, $\\mu > 0$, $\\rho > 0$, $\\varepsilon \\ge 0$, $K \\ge 0$.',
  numericalMethod: 'Initialisation explicite de Swamee-Jain suivie de 30 itérations de point fixe sur Colebrook-White.',
  references: [
    'Colebrook, C. F. (1939), Turbulent flow in pipes',
    'Diagramme de Moody (1944)',
  ],
};

export function calculateHeadLoss(params: {
  density: number | string;
  densityUnit: string;
  viscosity: number | string;
  viscosityUnit: string;
  diameter: number | string;
  diameterUnit: string;
  length: number | string;
  lengthUnit: string;
  roughness: number | string;
  roughnessUnit: string;
  flowRate: number | string;
  flowRateUnit: string;
  kSingular?: number | string;
  gravity?: number;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, { strictlyPositive: true });
  const checkMu = validateNumericInput('viscosity', 'Viscosité dynamique (μ)', params.viscosity, { strictlyPositive: true });
  const checkD = validateNumericInput('diameter', 'Diamètre intérieur (D)', params.diameter, { strictlyPositive: true });
  const checkL = validateNumericInput('length', 'Longueur de conduite (L)', params.length, { nonNegative: true });
  const checkEps = validateNumericInput('roughness', 'Rugosité absolue (ε)', params.roughness, { nonNegative: true });
  const checkQ = validateNumericInput('flowRate', 'Débit volumique (Q)', params.flowRate, { nonNegative: true });
  const checkK = validateNumericInput('kSingular', 'Somme des coefficients singuliers (K)', params.kSingular ?? 0, { nonNegative: true });

  [checkRho, checkMu, checkD, checkL, checkEps, checkQ, checkK].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const g = params.gravity || DEFAULT_GRAVITY_SI;
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const mu_si = toSI(checkMu.value!, params.viscosityUnit, 'dynamicViscosity');
  const D_si = toSI(checkD.value!, params.diameterUnit, 'length');
  const L_si = toSI(checkL.value!, params.lengthUnit, 'length');
  const eps_si = toSI(checkEps.value!, params.roughnessUnit, 'roughness');
  const Q_si = toSI(checkQ.value!, params.flowRateUnit, 'flowRate');
  const K_val = checkK.value!;

  const A = (Math.PI * D_si * D_si) / 4;
  const v = Q_si / A;
  const re = (rho_si * v * D_si) / mu_si;
  const relRoughness = eps_si / D_si;
  const friction = solveFrictionFactor(re, relRoughness);

  const dynHead = (v * v) / (2 * g);
  const hf = friction.f * (L_si / D_si) * dynHead;
  const hs = K_val * dynHead;
  const hTotal = hf + hs;
  const deltaP = rho_si * g * hTotal;
  const powerLoss = Q_si * deltaP;

  const warnings: string[] = [];
  if (relRoughness > 0.05) {
    warnings.push(
      'Rugosité relative $\\varepsilon/D > 0{,}05$ : au-delà du domaine usuel du diagramme de Moody standard.'
    );
  }
  if (friction.regime === 'transition') {
    warnings.push(
      'Écoulement dans la zone de transition ($2\\,300 \\le Re \\le 4\\,000$) : le facteur de frottement $f$ est interpolé à titre indicatif.'
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'head_loss',
      toolTitle: 'Pertes de charge (Darcy-Weisbach)',
      model: MODEL_HEAD_LOSS,
      inputs: [
        { id: 'density', label: 'Masse volumique', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rho_si, siUnit: 'kg/m³' },
        { id: 'viscosity', label: 'Viscosité dynamique', symbol: '\\mu', value: checkMu.value!, unit: params.viscosityUnit, siValue: mu_si, siUnit: 'Pa·s' },
        { id: 'diameter', label: 'Diamètre intérieur', symbol: 'D', value: checkD.value!, unit: params.diameterUnit, siValue: D_si, siUnit: 'm' },
        { id: 'length', label: 'Longueur', symbol: 'L', value: checkL.value!, unit: params.lengthUnit, siValue: L_si, siUnit: 'm' },
        { id: 'roughness', label: 'Rugosité absolue', symbol: '\\varepsilon', value: checkEps.value!, unit: params.roughnessUnit, siValue: eps_si, siUnit: 'm' },
        { id: 'flowRate', label: 'Débit volumique', symbol: 'Q', value: checkQ.value!, unit: params.flowRateUnit, siValue: Q_si, siUnit: 'm³/s' },
        { id: 'kSingular', label: 'Coefficient singulier total', symbol: '\\sum K', value: K_val, unit: '-', siValue: K_val, siUnit: '-' },
      ],
      steps: [
        {
          title: 'Vitesse moyenne et nombre de Reynolds',
          formulaLatex: 'v = \\frac{4Q}{\\pi D^2}, \\quad Re = \\frac{\\rho v D}{\\mu}',
          resultText: `$v = ${formatScientific(v)}\\text{ m/s}$ ; $Re = ${formatScientific(re, 1)}$ ; $\\varepsilon/D = ${formatScientific(relRoughness)}$`,
        },
        {
          title: `Facteur de frottement de Darcy (${friction.method})`,
          formulaLatex:
            friction.regime === 'laminaire'
              ? 'f = \\frac{64}{Re}'
              : '\\frac{1}{\\sqrt{f}} = -2\\log_{10}\\left(\\frac{\\varepsilon/D}{3{,}7} + \\frac{2{,}51}{Re\\sqrt{f}}\\right)',
          resultText: `$f = ${formatScientific(friction.f, 4)}$`,
        },
        {
          title: 'Pertes de charge régulières et singulières',
          formulaLatex: '\\Delta H = h_f + h_s = \\left(f\\frac{L}{D} + \\sum K\\right)\\frac{v^2}{2g}',
          resultText: `$h_f = ${formatScientific(hf)}\\text{ m}$ ; $h_s = ${formatScientific(hs)}\\text{ m}$ ; $\\Delta H = ${formatScientific(hTotal)}\\text{ m}$`,
        },
      ],
      primaryResult: {
        label: 'Perte de charge totale',
        symbol: '\\Delta H',
        value: hTotal,
        unit: 'm',
        siValue: hTotal,
        siUnit: 'm',
        categoryLabel: `$\\Delta p = ${formatScientific(deltaP / 1000)}\\text{ kPa}$`,
      },
      secondaryResults: [
        { label: 'Facteur de frottement de Darcy', symbol: 'f', value: friction.f, unit: '-', siValue: friction.f, siUnit: '-', note: friction.method },
        { label: 'Perte de charge régulière', symbol: 'h_f', value: hf, unit: 'm', siValue: hf, siUnit: 'm' },
        { label: 'Perte de charge singulière', symbol: 'h_s', value: hs, unit: 'm', siValue: hs, siUnit: 'm' },
        { label: 'Chute de pression', symbol: '\\Delta p', value: deltaP / 1000, unit: 'kPa', siValue: deltaP, siUnit: 'Pa' },
        { label: 'Nombre de Reynolds', symbol: 'Re', value: re, unit: '-', siValue: re, siUnit: '-' },
        { label: 'Puissance hydraulique dissipée', symbol: '\\mathcal{P}_f', value: powerLoss, unit: 'W', siValue: powerLoss, siUnit: 'W' },
      ],
      interpretation: `Pour un débit de $${formatScientific(checkQ.value!)}\\text{ ${params.flowRateUnit}}$ ($v = ${formatScientific(v)}\\text{ m/s}$, $Re = ${formatScientific(re, 0)}$), le facteur de frottement vaut $f = ${formatScientific(friction.f, 4)}$. La perte de charge totale atteint $${formatScientific(hTotal)}\\text{ m}$ de colonne de fluide, soit une chute de pression de $${formatScientific(deltaP / 1000)}\\text{ kPa}$ et une puissance dissipée de $${formatScientific(powerLoss)}\\text{ W}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 8. Venturimètre : Q = Cd * A2 * sqrt(2 * dp / (rho * (1 - beta^4)))
// ============================================================================
export const MODEL_VENTURI: ModelMetadata = {
  id: 'venturi_meter_v1',
  name: 'Débitmètre à tube de Venturi',
  version: '1.0.0',
  formulaLatex:
    'Q = C_d A_2 \\sqrt{\\frac{2 \\Delta p}{\\rho (1 - \\beta^4)}}, \\quad \\beta = \\frac{D_2}{D_1}',
  assumptions: [
    'Conduite horizontale ($z_1 = z_2$) ou $\\Delta p$ mesurée après correction piézométrique.',
    'Fluide incompressible en écoulement stationnaire.',
    'Coefficient de décharge $C_d$ intégrant les pertes dans le convergent (typiquement $0{,}95$ à $0{,}99$).',
  ],
  validityDomain: '$0 < D_2 < D_1$ ; $0 < C_d \\le 1$ ; $\\Delta p \\ge 0$ ; $\\rho > 0$.',
  references: ['Norme ISO 5167-4 (Tubes de Venturi)'],
};

export function calculateVenturi(params: {
  d1: number | string;
  d1Unit: string;
  d2: number | string;
  d2Unit: string;
  deltaP: number | string;
  deltaPUnit: string;
  density: number | string;
  densityUnit: string;
  cd: number | string;
  outputUnit?: string;
}): EngineResult<CalculationOutput> {
  const errors: ValidationIssue[] = [];
  const checkD1 = validateNumericInput('d1', 'Diamètre amont (D₁)', params.d1, { strictlyPositive: true });
  const checkD2 = validateNumericInput('d2', 'Diamètre au col (D₂)', params.d2, { strictlyPositive: true });
  const checkDP = validateNumericInput('deltaP', 'Pression différentielle (Δp)', params.deltaP, { nonNegative: true });
  const checkRho = validateNumericInput('density', 'Masse volumique (ρ)', params.density, { strictlyPositive: true });
  const checkCd = validateNumericInput('cd', 'Coefficient de décharge (Cd)', params.cd, {
    strictlyPositive: true,
    max: 1,
  });

  [checkD1, checkD2, checkDP, checkRho, checkCd].forEach((c) => {
    if (c.error) errors.push(c.error);
  });
  if (errors.length > 0) return { ok: false, errors };

  const D1_si = toSI(checkD1.value!, params.d1Unit, 'length');
  const D2_si = toSI(checkD2.value!, params.d2Unit, 'length');
  if (D2_si >= D1_si) {
    return {
      ok: false,
      errors: [
        {
          field: 'd2',
          message:
            'Le diamètre au col (D₂) doit être strictement inférieur au diamètre amont (D₁) pour créer un convergent Venturi.',
        },
      ],
    };
  }

  const dp_si = toSI(checkDP.value!, params.deltaPUnit, 'pressure');
  const rho_si = toSI(checkRho.value!, params.densityUnit, 'density');
  const Cd = checkCd.value!;

  const beta = D2_si / D1_si;
  const A1 = (Math.PI * D1_si * D1_si) / 4;
  const A2 = (Math.PI * D2_si * D2_si) / 4;
  const qIdeal = A2 * Math.sqrt((2 * dp_si) / (rho_si * (1 - Math.pow(beta, 4))));
  const qReal = Cd * qIdeal;

  const outUnit = params.outputUnit || 'L/s';
  const qOut = fromSI(qReal, outUnit, 'flowRate');

  const v1 = qReal / A1;
  const v2 = qReal / A2;

  const warnings: string[] = [];
  if (beta < 0.3 || beta > 0.75) {
    warnings.push(
      `Rapport des diamètres $\\beta = ${formatScientific(beta, 2)}$ hors de la plage normalisée ISO 5167 ($0{,}3 \\le \\beta \\le 0{,}75$).`
    );
  }

  return {
    ok: true,
    data: {
      id: makeId('calc'),
      toolId: 'venturi',
      toolTitle: 'Tube de Venturi',
      model: MODEL_VENTURI,
      inputs: [
        { id: 'd1', label: 'Diamètre amont', symbol: 'D_1', value: checkD1.value!, unit: params.d1Unit, siValue: D1_si, siUnit: 'm' },
        { id: 'd2', label: 'Diamètre au col', symbol: 'D_2', value: checkD2.value!, unit: params.d2Unit, siValue: D2_si, siUnit: 'm' },
        { id: 'deltaP', label: 'Différence de pression', symbol: '\\Delta p', value: checkDP.value!, unit: params.deltaPUnit, siValue: dp_si, siUnit: 'Pa' },
        { id: 'density', label: 'Masse volumique', symbol: '\\rho', value: checkRho.value!, unit: params.densityUnit, siValue: rho_si, siUnit: 'kg/m³' },
        { id: 'cd', label: 'Coefficient de décharge', symbol: 'C_d', value: Cd, unit: '-', siValue: Cd, siUnit: '-' },
      ],
      steps: [
        {
          title: 'Calcul du rapport géométrique $\\beta$ et des sections',
          formulaLatex: '\\beta = \\frac{D_2}{D_1}, \\quad A_2 = \\frac{\\pi D_2^2}{4}',
          resultText: `$\\beta = ${formatScientific(beta, 3)}$ ; $A_2 = ${formatScientific(A2)}\\text{ m}^2$`,
        },
        {
          title: 'Débit idéal (fluide parfait)',
          formulaLatex: 'Q_{\\text{th}} = A_2 \\sqrt{\\frac{2 \\Delta p}{\\rho (1 - \\beta^4)}}',
          resultText: `$Q_{\\text{th}} = ${formatScientific(qIdeal)}\\text{ m}^3/\\text{s}$`,
        },
        {
          title: 'Débit réel corrigé par $C_d$',
          formulaLatex: 'Q = C_d \\cdot Q_{\\text{th}}',
          resultText: `$Q = ${formatScientific(qReal)}\\text{ m}^3/\\text{s}$`,
        },
      ],
      primaryResult: {
        label: 'Débit volumique réel',
        symbol: 'Q',
        value: qOut,
        unit: outUnit,
        siValue: qReal,
        siUnit: 'm³/s',
      },
      secondaryResults: [
        { label: 'Débit théorique ($C_d = 1$)', symbol: 'Q_{\\text{th}}', value: fromSI(qIdeal, outUnit, 'flowRate'), unit: outUnit, siValue: qIdeal, siUnit: 'm³/s' },
        { label: 'Rapport des diamètres', symbol: '\\beta', value: beta, unit: '-', siValue: beta, siUnit: '-' },
        { label: 'Vitesse amont', symbol: 'v_1', value: v1, unit: 'm/s', siValue: v1, siUnit: 'm/s' },
        { label: 'Vitesse au col', symbol: 'v_2', value: v2, unit: 'm/s', siValue: v2, siUnit: 'm/s' },
      ],
      interpretation: `Pour une dépression mesurée de $${formatScientific(checkDP.value!)}\\text{ ${params.deltaPUnit}}$ au col du Venturi ($\\beta = ${formatScientific(beta, 2)}$), le débit volumique réel s’élève à $${formatScientific(qOut)}\\text{ ${outUnit}}$, avec une accélération du fluide de $${formatScientific(v1)}\\text{ m/s}$ à $${formatScientific(v2)}\\text{ m/s}$.`,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}
