export type FluidFamilyId = 'water' | 'air' | 'glycol_water' | 'seawater';

export interface ParametricFluidSpec {
  family: FluidFamilyId;
  temperatureC: number;
  pressureKpa?: number; // Relevant for compressible/gas air
  glycolMassPercent?: number; // 10..60 % for ethylene-glycol water mix
}

export interface ComputedFluidProperties {
  family: FluidFamilyId;
  label: string;
  temperatureC: number;
  densityKgM3: number;
  dynamicViscosityPaS: number;
  kinematicViscosityM2S: number;
  vaporPressureKpa: number;
  category: 'liquide' | 'gaz';
  validityLabel: string;
  warnings: string[];
  correlationSource: string;
}

export const FLUID_FAMILY_META: Array<{
  id: FluidFamilyId;
  label: string;
  minT: number;
  maxT: number;
  defaultT: number;
  category: 'liquide' | 'gaz';
}> = [
  { id: 'water', label: 'Eau pure (liquide)', minT: 0, maxT: 100, defaultT: 20, category: 'liquide' },
  { id: 'air', label: 'Air sec (gaz parfait)', minT: -30, maxT: 200, defaultT: 20, category: 'gaz' },
  { id: 'glycol_water', label: 'Eau glycolée (MEG)', minT: -25, maxT: 95, defaultT: 20, category: 'liquide' },
  { id: 'seawater', label: 'Eau de mer (35 g/kg)', minT: 0, maxT: 40, defaultT: 20, category: 'liquide' },
];

/**
 * Computes temperature-dependent thermophysical properties using deterministic SI correlations.
 */
export function computeFluidPropertiesAtTemperature(
  spec: ParametricFluidSpec
): ComputedFluidProperties {
  const warnings: string[] = [];
  const T = Number.isFinite(spec.temperatureC) ? spec.temperatureC : 20;
  const P_kpa = Number.isFinite(spec.pressureKpa) && (spec.pressureKpa ?? 0) > 0
    ? spec.pressureKpa!
    : 101.325;

  if (spec.family === 'air') {
    const clampedT = Math.max(-50, Math.min(300, T));
    if (T < -30 || T > 200) {
      warnings.push('Température hors plage usuelle (-30 °C à 200 °C) : précision de Sutherland réduite.');
    }
    const Tk = clampedT + 273.15;
    const R_air = 287.058; // J/(kg·K)
    const density = (P_kpa * 1000) / (R_air * Tk);

    // Sutherland viscosity law for dry air
    const mu0 = 1.716e-5;
    const T0 = 273.15;
    const S = 110.4;
    const mu = mu0 * Math.pow(Tk / T0, 1.5) * ((T0 + S) / (Tk + S));

    return {
      family: 'air',
      label: `Air sec (${clampedT.toFixed(1)} °C, ${P_kpa.toFixed(1)} kPa)`,
      temperatureC: clampedT,
      densityKgM3: density,
      dynamicViscosityPaS: mu,
      kinematicViscosityM2S: mu / density,
      vaporPressureKpa: 0,
      category: 'gaz',
      validityLabel: 'Gaz sec, M < 0,3 (hypothèse incompressible)',
      warnings,
      correlationSource: 'Loi des gaz parfaits + loi de viscosité de Sutherland',
    };
  }

  if (spec.family === 'glycol_water') {
    const conc = Math.max(10, Math.min(60, spec.glycolMassPercent ?? 30));
    const clampedT = Math.max(-35, Math.min(100, T));
    // Approximate freezing point of aqueous ethylene glycol (°C)
    const freezeC = -0.32 * conc - 0.0085 * conc * conc;
    if (clampedT <= freezeC) {
      warnings.push(
        `Température inférieure au point de congélation estimé (${freezeC.toFixed(1)} °C pour ${conc}% MEG).`
      );
    }
    if (clampedT > 95) {
      warnings.push('Température élevée (> 95 °C) : risque de vaporisation sans pressurisation.');
    }

    const frac = conc / 100;
    const waterProps = computeWaterCorrelations(Math.max(0, clampedT));
    // Density of MEG-water solution (interpolated from ASHRAE engineering data)
    const rhoMeg20 = 1113.2;
    const rhoMeg = rhoMeg20 - 0.70 * (clampedT - 20);
    const rhoWaterRef = 999.84 - 0.068 * clampedT - 0.0036 * clampedT * clampedT;
    const rhoMix = 1 / ((1 - frac) / Math.max(950, rhoWaterRef) + frac / Math.max(1000, rhoMeg)) + 6 * frac * (1 - frac);

    // Dynamic viscosity rises strongly at cold temperatures and high glycol concentration
    const tk = clampedT + 273.15;
    const lnMuWater = Math.log(waterProps.dynamicViscosityPaS);
    const megViscFactor = Math.exp(frac * (2.65 + (293.15 - tk) * 0.028) + 1.45 * frac * frac);
    const muMix = Math.exp(lnMuWater) * megViscFactor;
    const pvKpa = waterProps.vaporPressureKpa * (1 - 0.45 * frac);

    return {
      family: 'glycol_water',
      label: `Eau glycolée ${conc.toFixed(0)} % (${clampedT.toFixed(1)} °C)`,
      temperatureC: clampedT,
      densityKgM3: rhoMix,
      dynamicViscosityPaS: muMix,
      kinematicViscosityM2S: muMix / rhoMix,
      vaporPressureKpa: pvKpa,
      category: 'liquide',
      validityLabel: `Mélange MEG ${conc.toFixed(0)}% · Gel ≈ ${freezeC.toFixed(1)} °C`,
      warnings,
      correlationSource: 'Corrélation fluide caloporteur ASHRAE (eau / mono-éthylène glycol)',
    };
  }

  if (spec.family === 'seawater') {
    const clampedT = Math.max(0, Math.min(45, T));
    if (T < 0 || T > 40) {
      warnings.push('Corrélation eau de mer calibrée entre 0 °C et 40 °C (salinité 35 g/kg).');
    }
    const w = computeWaterCorrelations(clampedT);
    // Sharqawy et al. (2010) simplified seawater adjustment at S = 35 g/kg
    const S = 0.035;
    const rhoSea = w.densityKgM3 + S * (805.0 - 3.0 * clampedT + 0.03 * clampedT * clampedT);
    const muSea = w.dynamicViscosityPaS * (1 + (1.541 + 0.01998 * clampedT) * S + (7.974 - 0.0756 * clampedT) * S * S);
    const pvSea = w.vaporPressureKpa * (1 - 0.537 * S);

    return {
      family: 'seawater',
      label: `Eau de mer 35 g/kg (${clampedT.toFixed(1)} °C)`,
      temperatureC: clampedT,
      densityKgM3: rhoSea,
      dynamicViscosityPaS: muSea,
      kinematicViscosityM2S: muSea / rhoSea,
      vaporPressureKpa: pvSea,
      category: 'liquide',
      validityLabel: 'Salinité standard 35 g/kg, 0–40 °C',
      warnings,
      correlationSource: 'Sharqawy et al. (2010) — Propriétés thermophysiques eau de mer',
    };
  }

  // Default: pure liquid water
  const clampedT = Math.max(0, Math.min(100, T));
  if (T < 0) {
    warnings.push('Température ≤ 0 °C : eau à l’état solide (glace) à pression atmosphérique.');
  } else if (T > 100) {
    warnings.push('Température > 100 °C : ébullition à 101,325 kPa (nécessite pressurisation).');
  }
  const w = computeWaterCorrelations(clampedT);
  if (w.vaporPressureKpa > 30) {
    warnings.push(`Pression de vapeur saturante élevée (${w.vaporPressureKpa.toFixed(1)} kPa) : vigilance cavitation.`);
  }

  return {
    family: 'water',
    label: `Eau pure (${clampedT.toFixed(1)} °C)`,
    temperatureC: clampedT,
    densityKgM3: w.densityKgM3,
    dynamicViscosityPaS: w.dynamicViscosityPaS,
    kinematicViscosityM2S: w.dynamicViscosityPaS / w.densityKgM3,
    vaporPressureKpa: w.vaporPressureKpa,
    category: 'liquide',
    validityLabel: 'Eau liquide 0–100 °C (1 atm)',
    warnings,
    correlationSource: 'Kell / Tanaka (ρ), Vogel–Fulcher (μ), Antoine (p_v)',
  };
}

function computeWaterCorrelations(T: number): {
  densityKgM3: number;
  dynamicViscosityPaS: number;
  vaporPressureKpa: number;
} {
  // Tanaka et al. (2001) CIPM formula for air-free water density
  const a1 = -3.983035;
  const a2 = 301.797;
  const a3 = 522528.9;
  const a4 = 69.34881;
  const a5 = 999.97495;
  const densityKgM3 = a5 * (1 - (Math.pow(T + a1, 2) * (T + a2)) / (a3 * (T + a4)));

  // Vogel equation for dynamic viscosity of liquid water
  const Tk = T + 273.15;
  const dynamicViscosityPaS = 2.414e-5 * Math.pow(10, 247.8 / (Tk - 140));

  // Antoine equation for water saturation vapor pressure (mmHg -> kPa)
  const pvMmHg = Math.pow(10, 8.07131 - 1730.63 / (233.426 + T));
  const vaporPressureKpa = pvMmHg * 0.133322368;

  return { densityKgM3, dynamicViscosityPaS, vaporPressureKpa };
}
