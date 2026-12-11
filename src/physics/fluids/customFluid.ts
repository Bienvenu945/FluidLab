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

export interface EfficiencyHillGrid {
  qValues: number[];
  speedValues: number[];
  etaGrid: number[][]; // [speedIdx][qIdx] in %
  maxEta: number;
  minEta: number;
}
