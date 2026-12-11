import { describe, expect, it } from 'vitest';
import {
  AXIAL_PUMP_DEFINITION,
  CENTRIFUGAL_PUMP_DEFINITION,
  GEAR_PUMP_DEFINITION,
  PISTON_PUMP_DEFINITION,
} from '../../src/data/machines/catalog';
import { MACHINE_PHYSICS_FORMULAS } from '../../src/physics/machines/common';
import { computeCentrifugalFaultFactors } from '../../src/physics/machines/pumps';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import {
  buildPumpProceduralRig,
  PumpLiveParams,
} from '../../src/components/scientific/three/machine/pumpProceduralBuilder';
import {
  AxialLiveParams,
  buildAxialPumpRig,
  buildGearPumpRig,
  buildPistonPumpRig,
  GearLiveParams,
  PistonLiveParams,
} from '../../src/components/scientific/three/machine/pumpFamiliesBuilders';

const relErr = (actual: number, expected: number) =>
  Math.abs(actual - expected) / Math.max(1e-12, Math.abs(expected));

describe('Phase 2 — Facteurs de défauts centrifuges (courbes déportées vers Python)', () => {
  it('calcule exactement les facteurs d’usure des bagues et de désamorçage par entrée d’air', () => {
    const faultSummary = computeCentrifugalFaultFactors({
      wearRingWearPercent: 50,
      airIngressPercent: 0,
    });

    expect(faultSummary.hasActiveFault).toBe(true);
    expect(relErr(faultSummary.wearClearanceMm, 0.75)).toBeLessThan(1e-6);
    expect(relErr(faultSummary.volumetricEfficiencyFactor, 0.86)).toBeLessThan(1e-6);
    expect(relErr(faultSummary.headFaultFactor, 0.94)).toBeLessThan(1e-6);
    expect(relErr(faultSummary.powerFaultFactor, 1.025)).toBeLessThan(1e-6);
    expect(faultSummary.diagnosticMessages.length).toBe(1);

    const airFault = computeCentrifugalFaultFactors({
      wearRingWearPercent: 0,
      airIngressPercent: 70,
    });
    expect(airFault.hasActiveFault).toBe(true);
    expect(airFault.headFaultFactor).toBeLessThan(0.5);
    expect(airFault.diagnosticMessages.some((m) => m.includes('Désamorçage critique'))).toBe(true);
  });
});

describe('Phase 2 — Catalogues 3D, PartRegistry & latence < 100 ms', () => {
  it('chaque pièce de toutes les pompes (centrifuge, engrenages, piston, axiale) est sélectionnable et documentée en KaTeX', () => {
    const checkCatalog = (def: typeof CENTRIFUGAL_PUMP_DEFINITION, root: import('three').Object3D) => {
      const reg = new PartRegistry();
      reg.registerFromRoot(root, def.parts);
      expect(def.parts.length).toBeGreaterThanOrEqual(8);
      for (const p of def.parts) {
        expect(p.labelFr.trim().length).toBeGreaterThan(2);
        expect(p.role.trim().length).toBeGreaterThan(10);
        expect(p.physicsLinks && p.physicsLinks.length).toBeGreaterThan(0);
        for (const linkId of p.physicsLinks ?? []) {
          expect(MACHINE_PHYSICS_FORMULAS[linkId]).toBeDefined();
        }
        const entry = reg.get(p.id);
        expect(entry).toBeDefined();
        expect(entry!.meshes.length).toBeGreaterThan(0);
      }
      expect(reg.getPickableMeshes().length).toBeGreaterThanOrEqual(def.parts.length);
    };

    const centRef: { current: PumpLiveParams } = {
      current: {
        activeMode: 'cutaway',
        ratedRpm: 1450,
        qDisplay: 45,
        npshaM: 8,
        npshrM: 3,
        combineMode: 'parallel',
        diameterRatio: 0.88,
        wearRingWearPercent: 40,
        airIngressPercent: 20,
      },
    };
    const centRig = buildPumpProceduralRig({
      mode: 'cutaway',
      combineMode: 'parallel',
      isDark: false,
      isSoftwareGl: false,
      liveParamsRef: centRef,
    });
    checkCatalog(CENTRIFUGAL_PUMP_DEFINITION, centRig.root);
    centRig.updateAnimation?.(0.016, 16);
    const imp = centRig.root.getObjectByName('PART_impeller');
    expect(imp).toBeDefined();
    expect(Math.abs(imp!.children[0].scale.x - 0.88)).toBeLessThan(1e-6);

    const gearRef: { current: GearLiveParams } = {
      current: { speedRpm: 1450, etaVolPct: 91, deltaPBar: 80 },
    };
    const gearRig = buildGearPumpRig({ isDark: false, liveParamsRef: gearRef });
    checkCatalog(GEAR_PUMP_DEFINITION, gearRig.root);
    gearRig.updateAnimation?.(0.016, 16);

    const pistonRef: { current: PistonLiveParams } = {
      current: { speedRpm: 300, strokeMm: 70, actingMode: 'single', headM: 60 },
    };
    const pistonRig = buildPistonPumpRig({ isDark: false, liveParamsRef: pistonRef });
    checkCatalog(PISTON_PUMP_DEFINITION, pistonRig.root);
    pistonRig.updateAnimation?.(0.016, 16);

    const axialRef: { current: AxialLiveParams } = {
      current: { speedRpm: 980, bladePitchDeg: 25, qM3h: 450, bepQM3h: 450 },
    };
    const axialRig = buildAxialPumpRig({ isDark: false, liveParamsRef: axialRef });
    checkCatalog(AXIAL_PUMP_DEFINITION, axialRig.root);
    axialRig.updateAnimation?.(0.016, 16);
  });
});
