import { describe, expect, it } from 'vitest';
import {
  computeHydraulicProfile,
  computePumpEfficiencyHillSurface,
  coupleViscosityAndDensity,
  DEFAULT_CUSTOM_FLUID,
  validateCustomFluidBounds,
} from '../../src/physics/fluids/customFluid';
import {
  evaluatePolynomial,
  fitPolynomial,
} from '../../src/physics/calculations/pumps';
import {
  evaluateGearPump,
  simulateCentrifugalLive,
} from '../../src/physics/machines/pumps';
import { evaluatePeltonTurbine } from '../../src/physics/machines/turbines';
import { evaluateCentrifugalCompressor } from '../../src/physics/machines/compressors';
import { createReferenceExamplePumpStudy } from '../../src/features/pumps/pumpPresets';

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

describe('Pure TypeScript offline curve engines', () => {
  it('computes Venturi hydraulic profile and pressure drop in browser TS', () => {
    const profile = computeHydraulicProfile({
      geometry: 'venturi',
      densityKgM3: 998.2,
      viscosityPaS: 1.002e-3,
      diameterM: 0.1,
      secondaryDiameterM: 0.05,
      lengthM: 4,
      roughnessM: 4.5e-5,
      flowRateM3s: 0.015,
      pInletKpa: 180,
      nPoints: 41,
    });

    expect(profile.points).toHaveLength(41);
    expect(profile.reynolds).toBeGreaterThan(1e5);
    expect(profile.throatVelocityMs).toBeGreaterThan(profile.points[0].velocityMs);
    expect(profile.throatPressureKpa).toBeLessThan(180);
  });

  it('fits polynomials and builds pump efficiency hill surfaces & centrifugal live curves', () => {
    const fit = fitPolynomial([0, 1, 2, 3, 4], [1, 3, 7, 13, 21], 2);
    expect(fit).not.toBeNull();
    expect(evaluatePolynomial(fit!.coefficients, 5)).toBeCloseTo(31, 4);

    const preset = createReferenceExamplePumpStudy();
    const sim = simulateCentrifugalLive(preset, 9.80665);
    expect(sim.effective.sampledPumpCurve.length).toBeGreaterThan(20);
    expect(sim.effective.operatingPoint.found).toBe(true);

    const qMax = Math.max(...sim.effective.points.map((p) => p.qUser));
    const hill = computePumpEfficiencyHillSurface(
      sim.effective.fitEta,
      sim.effectiveSpeedRpm,
      qMax
    );
    expect(hill).not.toBeNull();
    expect(hill!.etaGrid.length).toBe(16);
    expect(hill!.maxEta).toBeGreaterThan(10);
  });

  it('generates gear pump, Pelton turbine, and centrifugal compressor sweeps offline', () => {
    const gear = evaluateGearPump({
      displacementCm3PerRev: 28,
      speedRpm: 1450,
      deltaPressureBar: 60,
      fluidDensityKgM3: 870,
      fluidViscosityPaS: 0.045,
      leakageGeomFactorE13: 2.5,
      mechanicalEfficiencyPercent: 92,
    });
    expect(gear.pressureSweepCurve.length).toBeGreaterThan(10);
    expect(gear.qNetM3h).toBeGreaterThan(0);

    const pelton = evaluatePeltonTurbine({
      headNetM: 340,
      conduitLossM: 22,
      wheelDiameterMm: 1400,
      nozzleMaxDiameterMm: 120,
      jetCount: 2,
      needleOpeningPercent: 80,
      deflectorCutPercent: 0,
      speedRpm: 500,
      nozzleVelocityCoeffCv: 0.985,
      bucketExitAngleDeg: 173,
      bucketFrictionCoeff: 0.92,
      mechanicalEfficiencyPercent: 98,
      fluidDensityKgM3: 998.2,
    });
    expect(pelton.efficiencyCurve.length).toBeGreaterThan(10);
    expect(pelton.hillGrid.zGrid.length).toBeGreaterThan(5);
    expect(pelton.shaftPowerKw).toBeGreaterThan(1000);

    const comp = evaluateCentrifugalCompressor({
      gasId: 'air',
      p1Bar: 1.013,
      p2Bar: 2.8,
      t1Celsius: 15,
      polytropicExponentN: 1.45,
      stagesCount: 1,
      intercoolerEffectiveness: 0.9,
      mechanicalEfficiencyPercent: 96,
      impellerDiameterMm: 320,
      nominalSpeedRpm: 14500,
      speedRpm: 14500,
      nominalCorrectedFlowM3h: 4200,
      actualInletFlowM3h: 4100,
      igvAngleDeg: 0,
      nominalStageRatio: 2.6,
      surgeDemoForce: false,
    });
    expect(comp.centrifugalMap?.activeCurve.length).toBeGreaterThan(5);
    expect(comp.energyBalance.shaftPowerKw).toBeGreaterThan(0);
  });
});
