import { describe, expect, it } from 'vitest';
import {
  calculateBernoulli,
  calculateCircularArea,
  calculateDensity,
  calculateFlowAndVelocity,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateReynolds,
  calculateVenturi,
  solveFrictionFactor,
} from '../../src/physics/calculations/engine';
import { fromSI, toSI } from '../../src/physics/units/units';

describe('Système de conversions d’unités SI', () => {
  it('convertit correctement les longueurs, pressions et débits', () => {
    expect(toSI(50, 'mm', 'length')).toBeCloseTo(0.05, 8);
    expect(toSI(1, 'bar', 'pressure')).toBeCloseTo(100000, 6);
    expect(toSI(36, 'm3/h', 'flowRate')).toBeCloseTo(0.01, 8);
    expect(fromSI(0.002, 'L/s', 'flowRate')).toBeCloseTo(2, 8);
  });

  it('rejette une unité incompatible', () => {
    expect(() => toSI(10, 'bar', 'length')).toThrow();
  });
});

describe('Calculs de géométrie, débit et masse volumique', () => {
  it('calcule la section circulaire pour D = 100 mm', () => {
    const res = calculateCircularArea({ diameter: 100, diameterUnit: 'mm', outputUnit: 'cm2' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.primaryResult.siValue).toBeCloseTo(Math.PI * 0.01 / 4, 8);
      expect(res.data.primaryResult.value).toBeCloseTo(78.5398, 3);
    }
  });

  it('calcule la vitesse moyenne pour D = 50 mm et Q = 2 L/s', () => {
    const res = calculateFlowAndVelocity({
      mode: 'find_velocity',
      diameter: 50,
      diameterUnit: 'mm',
      flowRate: 2,
      flowRateUnit: 'L/s',
      outputUnit: 'm/s',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      // A = pi * 0.05^2 / 4 = 0.001963495 m^2; v = 0.002 / A = 1.01859 m/s
      expect(res.data.primaryResult.value).toBeCloseTo(1.01859, 4);
    }
  });

  it('calcule le débit par jaugeage (volume / temps)', () => {
    const res = calculateFlowAndVelocity({
      mode: 'volume_time',
      volume: 30,
      volumeUnit: 'L',
      time: 15,
      timeUnit: 's',
      outputUnit: 'L/s',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.primaryResult.value).toBeCloseTo(2, 6);
    }
  });

  it('calcule la masse volumique pour m = 5 kg et V = 4 L', () => {
    const res = calculateDensity({
      mass: 5,
      massUnit: 'kg',
      volume: 4,
      volumeUnit: 'L',
      outputUnit: 'kg/m3',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.primaryResult.value).toBeCloseTo(1250, 6);
    }
  });
});

describe('Hydrostatique et Nombre de Reynolds', () => {
  it('calcule p = p0 + rho*g*h à 10 m dans l’eau', () => {
    const res = calculateHydrostaticPressure({
      p0: 101.325,
      p0Unit: 'kPa',
      density: 1000,
      densityUnit: 'kg/m3',
      depth: 10,
      depthUnit: 'm',
      gravity: 9.81,
      outputUnit: 'kPa',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.primaryResult.value).toBeCloseTo(199.425, 3);
    }
  });

  it('identifie le régime laminaire et le régime turbulent', () => {
    const lam = calculateReynolds({
      density: 1261,
      densityUnit: 'kg/m3',
      velocity: 0.5,
      velocityUnit: 'm/s',
      diameter: 0.05,
      diameterUnit: 'm',
      viscosity: 1.41,
      viscosityUnit: 'Pa.s',
    });
    expect(lam.ok).toBe(true);
    if (lam.ok) {
      expect(lam.data.primaryResult.value).toBeCloseTo(22.358, 2);
      expect(lam.data.primaryResult.categoryLabel).toContain('laminaire');
    }

    const turb = calculateReynolds({
      density: 998.2,
      densityUnit: 'kg/m3',
      velocity: 2,
      velocityUnit: 'm/s',
      diameter: 50,
      diameterUnit: 'mm',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
    });
    expect(turb.ok).toBe(true);
    if (turb.ok) {
      expect(turb.data.primaryResult.value).toBeCloseTo(99620.76, 1);
      expect(turb.data.primaryResult.categoryLabel).toContain('turbulent');
    }
  });
});

describe('Bernoulli, Colebrook-White, Pertes de charge et Venturi', () => {
  it('vérifie la résolution de Colebrook-White contre une valeur de référence', () => {
    // Re = 1e5, eps/D = 0.002 => f ≈ 0.02514
    const fLam = solveFrictionFactor(1600, 0.001);
    expect(fLam.f).toBeCloseTo(64 / 1600, 8);
    expect(fLam.regime).toBe('laminaire');

    const fTurb = solveFrictionFactor(1e5, 0.002);
    expect(fTurb.regime).toBe('turbulent');
    // Check Colebrook-White residual: 1/sqrt(f) + 2*log10(eps/D/3.7 + 2.51/(Re*sqrt(f))) = 0
    const residual =
      1 / Math.sqrt(fTurb.f) +
      2 * Math.log10(0.002 / 3.7 + 2.51 / (1e5 * Math.sqrt(fTurb.f)));
    expect(Math.abs(residual)).toBeLessThan(1e-9);
  });

  it('calcule correctement Bernoulli entre deux diamètres horizontaux', () => {
    const res = calculateBernoulli({
      density: 1000,
      densityUnit: 'kg/m3',
      flowRate: 10,
      flowRateUnit: 'L/s',
      d1: 100,
      d1Unit: 'mm',
      z1: 0,
      z1Unit: 'm',
      p1: 200,
      p1Unit: 'kPa',
      d2: 50,
      d2Unit: 'mm',
      z2: 0,
      z2Unit: 'm',
      headLoss: 0,
      outputUnit: 'kPa',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      // v1 = 0.01 / (pi*0.1^2/4) = 1.27324 m/s ; v2 = 4*v1 = 5.09296 m/s
      // p2 = p1 + 0.5*rho*(v1^2 - v2^2) = 200000 + 500*(1.6211 - 25.9382) = 187841 Pa = 187.84 kPa
      expect(res.data.primaryResult.value).toBeCloseTo(187.841, 1);
    }
  });

  it('calcule les pertes de charge Darcy-Weisbach et singulières', () => {
    const res = calculateHeadLoss({
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
      diameter: 100,
      diameterUnit: 'mm',
      length: 50,
      lengthUnit: 'm',
      roughness: 0.045,
      roughnessUnit: 'mm_r',
      flowRate: 15,
      flowRateUnit: 'L/s',
      kSingular: 2.5,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.primaryResult.value).toBeGreaterThan(0);
      expect(res.data.secondaryResults.find((s) => s.symbol === 'f')?.value).toBeGreaterThan(0.014);
    }
  });

  it('calcule le débit d’un tube de Venturi et bloque D2 >= D1', () => {
    const invalid = calculateVenturi({
      d1: 50,
      d1Unit: 'mm',
      d2: 60,
      d2Unit: 'mm',
      deltaP: 10,
      deltaPUnit: 'kPa',
      density: 1000,
      densityUnit: 'kg/m3',
      cd: 0.98,
    });
    expect(invalid.ok).toBe(false);

    const valid = calculateVenturi({
      d1: 100,
      d1Unit: 'mm',
      d2: 50,
      d2Unit: 'mm',
      deltaP: 12,
      deltaPUnit: 'kPa',
      density: 1000,
      densityUnit: 'kg/m3',
      cd: 0.98,
      outputUnit: 'L/s',
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.primaryResult.value).toBeCloseTo(9.72, 1);
    }
  });
});

describe('Validation robuste des entrées invalides', () => {
  it('retourne des messages en français pour les entrées nulles, négatives ou non numériques', () => {
    const negD = calculateCircularArea({ diameter: -5, diameterUnit: 'mm' });
    expect(negD.ok).toBe(false);
    if (!negD.ok) {
      expect(negD.errors[0].message).toContain('strictement supérieur à 0');
    }

    const emptyV = calculateReynolds({
      density: 1000,
      densityUnit: 'kg/m3',
      velocity: '',
      velocityUnit: 'm/s',
      diameter: 50,
      diameterUnit: 'mm',
      viscosity: 1e-3,
      viscosityUnit: 'Pa.s',
    });
    expect(emptyV.ok).toBe(false);
    if (!emptyV.ok) {
      expect(emptyV.errors[0].message).toContain('obligatoire');
    }
  });
});
