import { describe, expect, it } from 'vitest';
import { computeFluidPropertiesAtTemperature } from '../../src/physics/fluids/fluidCorrelations';
import { NETWORK_PRESETS, solveHardyCrossNetwork } from '../../src/physics/calculations/hardyCross';

describe('Temperature-dependent fluid correlations f(T)', () => {
  it('computes pure liquid water accurately at 20 °C and 80 °C with vapor pressure cavitation alert', () => {
    const w20 = computeFluidPropertiesAtTemperature({ family: 'water', temperatureC: 20 });
    expect(w20.densityKgM3).toBeCloseTo(998.2, 1);
    expect(w20.dynamicViscosityPaS).toBeCloseTo(1.002e-3, 4);
    expect(w20.vaporPressureKpa).toBeCloseTo(2.33, 1);
    expect(w20.warnings).toHaveLength(0);

    const w80 = computeFluidPropertiesAtTemperature({ family: 'water', temperatureC: 80 });
    expect(w80.densityKgM3).toBeCloseTo(971.8, 0);
    expect(w80.dynamicViscosityPaS).toBeLessThan(0.4e-3);
    expect(w80.vaporPressureKpa).toBeGreaterThan(45);
    expect(w80.warnings.length).toBeGreaterThan(0);
  });

  it('computes dry air ideal gas density and Sutherland viscosity', () => {
    const air20 = computeFluidPropertiesAtTemperature({
      family: 'air',
      temperatureC: 20,
      pressureKpa: 101.325,
    });
    expect(air20.category).toBe('gaz');
    expect(air20.densityKgM3).toBeCloseTo(1.204, 2);
    expect(air20.dynamicViscosityPaS).toBeCloseTo(1.81e-5, 6);
  });

  it('computes ethylene glycol water mix and warns below freezing threshold', () => {
    const coldMix = computeFluidPropertiesAtTemperature({
      family: 'glycol_water',
      temperatureC: -22,
      glycolMassPercent: 30,
    });
    expect(coldMix.densityKgM3).toBeGreaterThan(1020);
    expect(coldMix.dynamicViscosityPaS).toBeGreaterThan(3e-3);
    expect(coldMix.warnings.some((w) => w.includes('congélation'))).toBe(true);
  });

  it('computes standard 35 g/kg seawater properties between 0 °C and 40 °C', () => {
    const sea = computeFluidPropertiesAtTemperature({ family: 'seawater', temperatureC: 20 });
    expect(sea.densityKgM3).toBeGreaterThan(1023);
    expect(sea.densityKgM3).toBeLessThan(1027);
    expect(sea.dynamicViscosityPaS).toBeGreaterThan(1.05e-3);
  });
});

describe('Meshed pipe network Hardy-Cross solver', () => {
  it('converges on both built-in network presets respecting Kirchhoff loop and mass laws', () => {
    for (const preset of NETWORK_PRESETS) {
      const solved = solveHardyCrossNetwork(preset);
      expect(solved.converged).toBe(true);
      expect(solved.maxLoopResidualM).toBeLessThan(1e-4);
      expect(solved.maxMassResidualLs).toBeLessThan(1e-4);
      expect(solved.totalSupplyLs).toBeCloseTo(solved.totalDemandLs, 2);
      expect(solved.nodes.every((n) => Number.isFinite(n.pressureKpa))).toBe(true);
    }
  });

  it('reflects hydraulic head changes and warns if source head causes negative node pressure', () => {
    const lowHeadNet = {
      ...NETWORK_PRESETS[0],
      nodes: NETWORK_PRESETS[0].nodes.map((n) =>
        n.id === 'A' ? { ...n, fixedHeadM: 6 } : { ...n }
      ),
    };
    const solved = solveHardyCrossNetwork(lowHeadNet);
    expect(solved.converged).toBe(true);
    expect(solved.nodes.some((n) => n.pressureHeadM < 0)).toBe(true);
    expect(solved.warnings.some((w) => w.includes('Pression négative'))).toBe(true);
  });
});
