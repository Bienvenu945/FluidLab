import { describe, expect, it } from 'vitest';
import {
  computeHydraulicProfileSeries,
  computePumpEfficiencyHillSurface,
  coupleViscosityAndDensity,
  DEFAULT_CUSTOM_FLUID,
  validateCustomFluidBounds,
} from '../../src/physics/fluids/customFluid';
import { fitPolynomial } from '../../src/physics/calculations/pumps';

describe('Custom SI fluid coupling, bounds validation, hydraulic profiles & efficiency hill', () => {
  it('couples dynamic and kinematic viscosity cleanly via mu = rho * nu', () => {
    const fromMu = coupleViscosityAndDensity({
      driver: 'mu',
      densityKgM3: 1000,
      dynamicViscosityPaS: 1e-3,
      kinematicViscosityM2S: 0,
    });
    expect(fromMu.valid).toBe(true);
    expect(fromMu.kinematicViscosityM2S).toBeCloseTo(1e-6, 10);

    const fromNu = coupleViscosityAndDensity({
      driver: 'nu',
      densityKgM3: 850,
      dynamicViscosityPaS: 0,
      kinematicViscosityM2S: 2e-5,
    });
    expect(fromNu.valid).toBe(true);
    expect(fromNu.dynamicViscosityPaS).toBeCloseTo(0.017, 6);

    const badRho = coupleViscosityAndDensity({
      driver: 'mu',
      densityKgM3: 0,
      dynamicViscosityPaS: 1e-3,
      kinematicViscosityM2S: 1e-6,
    });
    expect(badRho.valid).toBe(false);
  });

  it('validates physical bounds and detects boiling/zero/negative inputs', () => {
    const ok = validateCustomFluidBounds(DEFAULT_CUSTOM_FLUID);
    expect(ok.valid).toBe(true);
    expect(ok.errors).toHaveLength(0);

    const invalid = validateCustomFluidBounds({
      ...DEFAULT_CUSTOM_FLUID,
      densityKgM3: -10,
      temperatureC: -300,
      pressureKpa: 0,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(3);

    const boiling = validateCustomFluidBounds({
      ...DEFAULT_CUSTOM_FLUID,
      pressureKpa: 2,
      vaporPressureKpa: 5,
    });
    expect(boiling.valid).toBe(true);
    expect(boiling.warnings.length).toBeGreaterThan(0);
  });

  it('computes Venturi axial profile with throat velocity increase and static pressure drop', () => {
    const profile = computeHydraulicProfileSeries({
      geometry: 'venturi',
      densityKgM3: 998.2,
      viscosityPaS: 1.002e-3,
      diameterM: 0.1,
      secondaryDiameterM: 0.05,
      lengthM: 2.0,
      roughnessM: 0.000045,
      flowRateM3S: 0.012,
      pInletKpa: 220,
    });

    expect(profile.points.length).toBe(41);
    const inlet = profile.points[0];
    const throat = profile.points[Math.round(0.45 * 40)];
    expect(throat.velocityMs).toBeGreaterThan(inlet.velocityMs * 2.5);
    expect(throat.pressureKpa).toBeLessThan(inlet.pressureKpa);
    expect(profile.totalHeadLossM).toBeGreaterThan(0);
  });

  it('computes 3D pump efficiency hill grid across homologous speeds', () => {
    const fitEta = fitPolynomial(
      [0, 20, 40, 60, 80, 100],
      [0, 42, 68, 81, 79, 64],
      2
    );
    expect(fitEta).not.toBeNull();

    const grid = computePumpEfficiencyHillSurface({
      fitEta,
      ratedSpeedRpm: 1450,
      qMax: 100,
    });
    expect(grid).not.toBeNull();
    expect(grid!.speedValues.length).toBe(16);
    expect(grid!.qValues.length).toBe(24);
    expect(grid!.maxEta).toBeGreaterThan(70);
    expect(grid!.maxEta).toBeLessThanOrEqual(96);
  });
});
