import { DEFAULT_GRAVITY_SI, solveFrictionFactor } from '../calculations/engine';
import { evaluatePolynomial, PolynomialFit } from '../calculations/pumps';

export type FluidSourceMode = 'preset' | 'temp' | 'custom';

export interface CustomFluidSpec {
  name: string;
  category: 'liquide' | 'gaz';
  densityKgM3: number;
  dynamicViscosityPaS: number;
  kinematicViscosityM2S: number;
  temperatureC: number;
  pressureKpa: number;
  vaporPressureKpa: number;
  colorHex: string;
  opacity: number;
}

export const DEFAULT_CUSTOM_FLUID: CustomFluidSpec = {
  name: 'Fluide personnalisé',
  category: 'liquide',
  densityKgM3: 998.2,
  dynamicViscosityPaS: 1.002e-3,
  kinematicViscosityM2S: 1.002e-3 / 998.2,
  temperatureC: 20,
  pressureKpa: 101.325,
  vaporPressureKpa: 2.339,
  colorHex: '#0ea5e9',
  opacity: 0.78,
};

/**
 * Resolves consistent dynamic (mu) and kinematic (nu = mu / rho) viscosities
 * with strict zero-division and finiteness guards.
 */
export function coupleViscosityAndDensity(params: {
  driver: 'mu' | 'nu';
  densityKgM3: number;
  dynamicViscosityPaS: number;
  kinematicViscosityM2S: number;
}): {
  valid: boolean;
  densityKgM3: number;
  dynamicViscosityPaS: number;
  kinematicViscosityM2S: number;
  error?: string;
} {
  const { driver, densityKgM3, dynamicViscosityPaS, kinematicViscosityM2S } = params;
  if (!Number.isFinite(densityKgM3) || densityKgM3 <= 0) {
    return {
      valid: false,
      densityKgM3,
      dynamicViscosityPaS,
      kinematicViscosityM2S,
      error: 'La masse volumique ρ doit être strictement supérieure à 0 kg/m³.',
    };
  }

  if (driver === 'mu') {
    if (!Number.isFinite(dynamicViscosityPaS) || dynamicViscosityPaS <= 0) {
      return {
        valid: false,
        densityKgM3,
        dynamicViscosityPaS,
        kinematicViscosityM2S,
        error: 'La viscosité dynamique μ doit être strictement positive (> 0 Pa·s).',
      };
    }
    return {
      valid: true,
      densityKgM3,
      dynamicViscosityPaS,
      kinematicViscosityM2S: dynamicViscosityPaS / densityKgM3,
    };
  }

  if (!Number.isFinite(kinematicViscosityM2S) || kinematicViscosityM2S <= 0) {
    return {
      valid: false,
      densityKgM3,
      dynamicViscosityPaS,
      kinematicViscosityM2S,
      error: 'La viscosité cinématique ν doit être strictement positive (> 0 m²/s).',
    };
  }

  return {
    valid: true,
    densityKgM3,
    dynamicViscosityPaS: kinematicViscosityM2S * densityKgM3,
    kinematicViscosityM2S,
  };
}

/**
 * Validates physical bounds for user-supplied fluid and conduit conditions.
 */
export function validateCustomFluidBounds(spec: CustomFluidSpec): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Number.isFinite(spec.densityKgM3) || spec.densityKgM3 <= 0) {
    errors.push('Masse volumique ρ invalide (doit être > 0 kg/m³).');
  } else if (spec.densityKgM3 > 25000) {
    warnings.push('Masse volumique très élevée (> 25 000 kg/m³) : vérifiez les unités.');
  }

  if (!Number.isFinite(spec.dynamicViscosityPaS) || spec.dynamicViscosityPaS <= 0) {
    errors.push('Viscosité dynamique μ invalide (doit être > 0 Pa·s).');
  } else if (spec.dynamicViscosityPaS > 1000) {
    warnings.push('Viscosité dynamique extrêmement élevée (> 1 000 Pa·s).');
  }

  if (!Number.isFinite(spec.temperatureC) || spec.temperatureC <= -273.15) {
    errors.push('Température T invalide (doit être > −273,15 °C, zéro absolu).');
  } else if (spec.temperatureC > 1200) {
    warnings.push('Température très élevée (> 1 200 °C) : propriétés thermo-fluides à vérifier.');
  }

  if (!Number.isFinite(spec.pressureKpa) || spec.pressureKpa <= 0) {
    errors.push('Pression statique P invalide (doit être > 0 kPa absolus).');
  }

  if (!Number.isFinite(spec.vaporPressureKpa) || spec.vaporPressureKpa < 0) {
    errors.push('Pression de vapeur p_v ne peut pas être négative.');
  } else if (spec.category === 'liquide' && spec.vaporPressureKpa >= spec.pressureKpa) {
    warnings.push('Attention : p_v ≥ P statique, le liquide est en condition d’ébullition / cavitation.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export type FlowGeometryType =
  | 'straight'
  | 'venturi'
  | 'elbow90'
  | 'sudden_expansion'
  | 'sphere_obstacle';

export interface HydraulicProfilePoint {
  xM: number;
  localDiameterM: number;
  velocityMs: number;
  piezometricHeadM: number;
  totalEnergyHeadM: number;
  pressureKpa: number;
}

export interface HydraulicProfileSummary {
  points: HydraulicProfilePoint[];
  piezometerHeadsM: [number, number, number];
  piezometerLabels: [string, string, string];
  totalHeadLossM: number;
  deltaPressureKpa: number;
  throatVelocityMs: number;
  throatPressureKpa: number;
  reynolds: number;
  frictionFactor: number;
}

/**
 * Generates an accurate axial hydraulic grade line (LP = p/(rho*g) + z) and
 * energy grade line (LCT = LP + v^2/(2g)) along a 1D conduit or restriction.
 */
export function computeHydraulicProfileSeries(params: {
  geometry: FlowGeometryType;
  densityKgM3: number;
  viscosityPaS: number;
  diameterM: number;
  secondaryDiameterM?: number;
  lengthM: number;
  roughnessM: number;
  flowRateM3S: number;
  pInletKpa: number;
  zInletM?: number;
  zOutletM?: number;
  kSingular?: number;
  gravity?: number;
}): HydraulicProfileSummary {
  const g = params.gravity && params.gravity > 0 ? params.gravity : DEFAULT_GRAVITY_SI;
  const rho = Math.max(1e-6, params.densityKgM3);
  const mu = Math.max(1e-9, params.viscosityPaS);
  const d1 = Math.max(1e-4, params.diameterM);
  const L = Math.max(0.05, params.lengthM);
  const eps = Math.max(0, params.roughnessM);
  const Q = Math.max(0, params.flowRateM3S);
  const z1 = params.zInletM ?? 0;
  const z2 = params.zOutletM ?? 0;
  const kSing = Math.max(0, params.kSingular ?? 0);

  const d2Default =
    params.geometry === 'venturi'
      ? d1 * 0.55
      : params.geometry === 'sudden_expansion'
        ? d1 * 1.65
        : d1;
  const d2 = Math.max(1e-4, params.secondaryDiameterM ?? d2Default);

  const a1 = (Math.PI * d1 * d1) / 4;
  const v1 = Q / a1;
  const re = (rho * v1 * d1) / mu;
  const { f } = solveFrictionFactor(re, eps / d1);

  const dynHead1 = (v1 * v1) / (2 * g);
  const hfDarcy = f * (L / d1) * dynHead1;
  const hsSingular = kSing * dynHead1;

  // Additional Borda-Carnot loss for sudden expansion or bend/sphere disturbance
  let extraLossM = 0;
  if (params.geometry === 'sudden_expansion' && d2 > d1) {
    const vExp = Q / ((Math.PI * d2 * d2) / 4);
    extraLossM = Math.pow(v1 - vExp, 2) / (2 * g);
  } else if (params.geometry === 'elbow90') {
    extraLossM = 0.75 * dynHead1;
  } else if (params.geometry === 'sphere_obstacle') {
    extraLossM = 0.45 * dynHead1;
  }

  const totalLoss = hfDarcy + hsSingular + extraLossM;
  const hInletTotal = (params.pInletKpa * 1000) / (rho * g) + z1 + dynHead1;

  const steps = 40;
  const points: HydraulicProfilePoint[] = [];
  let minPressureKpa = Infinity;
  let maxLocalV = v1;

  for (let i = 0; i <= steps; i++) {
    const s = i / steps; // normalized [0, 1]
    const xM = s * L;
    const zLocal = z1 + (z2 - z1) * s;

    let localD = d1;
    if (params.geometry === 'venturi') {
      // Smooth convergent-throat-divergent profile centered at s = 0.45
      const gauss = Math.exp(-Math.pow((s - 0.45) / 0.14, 2));
      localD = d1 - (d1 - Math.min(d2, d1 * 0.92)) * gauss;
    } else if (params.geometry === 'sudden_expansion') {
      localD = s < 0.38 ? d1 : Math.max(d2, d1 * 1.15);
    } else if (params.geometry === 'sphere_obstacle') {
      // Local annular blockage around s = 0.45 (sphere radius ~0.35*R)
      const blockage = 0.16 * Math.exp(-Math.pow((s - 0.45) / 0.08, 2));
      localD = d1 * Math.sqrt(Math.max(0.35, 1 - blockage));
    }

    const aLocal = (Math.PI * localD * localD) / 4;
    const vLocal = Q / aLocal;
    const dynLocal = (vLocal * vLocal) / (2 * g);

    // Local energy drop
    let lossFraction = s;
    if (params.geometry === 'sudden_expansion') {
      lossFraction = s < 0.38 ? s * 0.4 : 0.4 * 0.38 + (s - 0.38) * 1.15;
      lossFraction = Math.min(1, lossFraction);
    } else if (params.geometry === 'elbow90' || params.geometry === 'sphere_obstacle') {
      const stepDrop = s > 0.48 ? 1 : 0;
      lossFraction = (hfDarcy * s + (hsSingular + extraLossM) * stepDrop) / Math.max(1e-9, totalLoss);
    }

    const totalEnergyHeadM = hInletTotal - totalLoss * Math.min(1, Math.max(0, lossFraction));
    const piezometricHeadM = totalEnergyHeadM - dynLocal;
    const pressureKpa = ((piezometricHeadM - zLocal) * rho * g) / 1000;

    if (pressureKpa < minPressureKpa) minPressureKpa = pressureKpa;
    if (vLocal > maxLocalV) maxLocalV = vLocal;

    points.push({
      xM,
      localDiameterM: localD,
      velocityMs: vLocal,
      piezometricHeadM,
      totalEnergyHeadM,
      pressureKpa,
    });
  }

  const p15 = points[Math.round(0.15 * steps)];
  const p45 = points[Math.round(0.45 * steps)];
  const p85 = points[Math.round(0.85 * steps)];

  const labels: [string, string, string] =
    params.geometry === 'venturi'
      ? ['Amont (1)', 'Col Venturi', 'Aval (2)']
      : params.geometry === 'sudden_expansion'
        ? ['Amont étroit', 'Zone élargie', 'Aval stabilisé']
        : params.geometry === 'elbow90'
          ? ['Entrée coude', 'Extrados 45°', 'Sortie aval']
          : params.geometry === 'sphere_obstacle'
            ? ['Amont sphère', 'Sillage obstacle', 'Aval rétabli']
            : ['Amont (0,15 L)', 'Milieu (0,45 L)', 'Aval (0,85 L)'];

  return {
    points,
    piezometerHeadsM: [
      p15.piezometricHeadM,
      p45.piezometricHeadM,
      p85.piezometricHeadM,
    ],
    piezometerLabels: labels,
    totalHeadLossM: totalLoss,
    deltaPressureKpa: points[0].pressureKpa - points[points.length - 1].pressureKpa,
    throatVelocityMs: maxLocalV,
    throatPressureKpa: minPressureKpa,
    reynolds: re,
    frictionFactor: f,
  };
}

export interface EfficiencyHillGrid {
  qValues: number[];
  speedValues: number[];
  etaGrid: number[][]; // [speedIdx][qIdx] in %
  maxEta: number;
  minEta: number;
}

/**
 * Generates a 3D efficiency hill surface eta(Q, N) across speeds [0.65*N1, 1.25*N1]
 * using centrifugal affinity scaling (Q ~ N, H ~ N^2) with mild Reynolds scale adjustment.
 */
export function computePumpEfficiencyHillSurface(params: {
  fitEta: PolynomialFit | null;
  ratedSpeedRpm: number;
  qMax: number;
}): EfficiencyHillGrid | null {
  const { fitEta, ratedSpeedRpm, qMax } = params;
  if (!fitEta || ratedSpeedRpm <= 0 || qMax <= 0) return null;

  const nCols = 24;
  const nRows = 16;
  const qMinGrid = Math.max(0, fitEta.xMin * 0.5);
  const qMaxGrid = Math.max(fitEta.xMax * 1.2, qMax * 1.15);

  const qValues = Array.from(
    { length: nCols },
    (_, i) => qMinGrid + ((qMaxGrid - qMinGrid) * i) / (nCols - 1)
  );
  const nMin = Math.round(ratedSpeedRpm * 0.6);
  const nMax = Math.round(ratedSpeedRpm * 1.25);
  const speedValues = Array.from(
    { length: nRows },
    (_, j) => nMin + ((nMax - nMin) * j) / (nRows - 1)
  );

  let maxEta = 0;
  let minEta = 100;

  const etaGrid = speedValues.map((nVal) => {
    const ratio = nVal / ratedSpeedRpm;
    // Slight Moody/scale correction at reduced speed (Ackeret-like empirical factor)
    const speedEfficiencyPenalty = ratio < 1 ? 1 - 0.08 * Math.pow(1 - ratio, 1.5) : 1 - 0.02 * Math.pow(ratio - 1, 2);

    return qValues.map((qVal) => {
      const qHomologous = qVal / Math.max(0.1, ratio);
      const rawEta = evaluatePolynomial(fitEta.coefficients, qHomologous);
      // Taper cleanly outside measured homologous envelope instead of diverging
      let envelopeFactor = 1;
      if (qHomologous < fitEta.xMin) {
        const span = Math.max(1, fitEta.xMin || fitEta.xMax * 0.2);
        envelopeFactor = Math.max(0, 1 - Math.pow((fitEta.xMin - qHomologous) / span, 2));
      } else if (qHomologous > fitEta.xMax) {
        const span = Math.max(1, fitEta.xMax * 0.35);
        envelopeFactor = Math.max(0, 1 - Math.pow((qHomologous - fitEta.xMax) / span, 2));
      }
      const etaClamped = Math.max(0, Math.min(96, rawEta * speedEfficiencyPenalty * envelopeFactor));
      if (etaClamped > maxEta) maxEta = etaClamped;
      if (etaClamped < minEta) minEta = etaClamped;
      return etaClamped;
    });
  });

  return {
    qValues,
    speedValues,
    etaGrid,
    maxEta: Math.max(1, maxEta),
    minEta,
  };
}
