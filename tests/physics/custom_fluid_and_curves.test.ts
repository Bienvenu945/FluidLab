import { describe, expect, it } from 'vitest';
import {
  coupleViscosityAndDensity,
  DEFAULT_CUSTOM_FLUID,
  validateCustomFluidBounds,
} from '../../src/physics/fluids/customFluid';

describe('Custom SI fluid coupling and bounds validation', () => {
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
});
