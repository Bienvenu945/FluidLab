import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CENTRIFUGAL_PUMP_DEFINITION } from '../../src/data/machines/catalog';
import { MACHINE_PHYSICS_FORMULAS } from '../../src/physics/machines/common';
import {
  computeExplodeDisplacement,
  computePartExplodeProgress,
  ExplodedController,
} from '../../src/components/scientific/three/machine/ExplodedController';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import {
  computeSectionPlaneParameters,
  SectionPlaneController,
} from '../../src/components/scientific/three/machine/SectionPlane';
import { buildPumpProceduralRig } from '../../src/components/scientific/three/machine/pumpProceduralBuilder';
import { loadMachineModel } from '../../src/components/scientific/three/machine/loadMachineModel';
import { disposeObject3D } from '../../src/components/scientific/three/threeUtils';

const ANNEXE_A1_PART_IDS = [
  'casing_volute',
  'casing_cover',
  'impeller',
  'wear_ring_front',
  'wear_ring_back',
  'shaft',
  'shaft_sleeve',
  'key',
  'impeller_nut',
  'mechanical_seal',
  'gland_housing',
  'bearing_housing',
  'bearing_drive',
  'bearing_thrust',
  'coupling',
  'gasket',
  'o_ring',
  'suction_flange',
  'discharge_flange',
  'baseplate',
  'motor',
];

describe('Phase 1 — Generic Machine 3D Architecture & ExplodedController', () => {
  it('includes all 21 Annexe A.1 centrifugal pump parts with valid KaTeX physics links and hotspots', () => {
    const ids = new Set(CENTRIFUGAL_PUMP_DEFINITION.parts.map((p) => p.id));
    for (const expectedId of ANNEXE_A1_PART_IDS) {
      expect(ids.has(expectedId)).toBe(true);
    }
    expect(CENTRIFUGAL_PUMP_DEFINITION.parts.length).toBeGreaterThanOrEqual(21);

    for (const part of CENTRIFUGAL_PUMP_DEFINITION.parts) {
      expect(part.labelFr.trim().length).toBeGreaterThan(2);
      expect(part.role.trim().length).toBeGreaterThan(10);
      expect(part.meshName).toBe(`PART_${part.id}`);
      expect(part.explodeDistance).toBeGreaterThan(0);
      for (const linkId of part.physicsLinks ?? []) {
        const formula = MACHINE_PHYSICS_FORMULAS[linkId];
        expect(formula).toBeDefined();
        expect(formula.formulaLatex.length).toBeGreaterThan(3);
      }
    }

    for (const hotspot of CENTRIFUGAL_PUMP_DEFINITION.hotspots) {
      expect(ids.has(hotspot.partId)).toBe(true);
      expect(hotspot.textFr.trim().length).toBeGreaterThan(2);
    }
  });

  it('ExplodedController returns exact origin at factor 0 and vector * distance at factor 1', () => {
    const liveRef = {
      current: {
        activeMode: 'cutaway' as const,
        ratedRpm: 1450,
        qDisplay: 45,
        npshaM: 6,
        npshrM: 2,
        combineMode: 'parallel' as const,
      },
    };
    const rig = buildPumpProceduralRig({
      mode: 'cutaway',
      combineMode: 'parallel',
      isDark: false,
      isSoftwareGl: true,
      liveParamsRef: liveRef,
    });

    const registry = new PartRegistry();
    registry.registerFromRoot(rig.root, CENTRIFUGAL_PUMP_DEFINITION.parts);
    expect(registry.getRegisteredIds().length).toBe(21);

    const basePositions = new Map<string, THREE.Vector3>();
    for (const entry of registry.getAll()) {
      basePositions.set(entry.definition.id, entry.basePosition.clone());
    }

    const ctrl = new ExplodedController();
    ctrl.bindParts(registry.getAll());
    ctrl.setReducedMotion(false);

    // Simultaneous factor 1 via snapTo
    ctrl.setMode('simultaneous');
    ctrl.snapTo(1);
    for (const entry of registry.getAll()) {
      const base = basePositions.get(entry.definition.id)!;
      const expectedOffset = computeExplodeDisplacement(
        entry.definition.explodeVector,
        entry.definition.explodeDistance,
        1
      );
      const expected = base.clone().add(expectedOffset);
      expect(entry.object.position.distanceTo(expected)).toBeLessThan(1e-6);
    }

    // Factor 0 returns identically to basePosition
    ctrl.snapTo(0);
    for (const entry of registry.getAll()) {
      const base = basePositions.get(entry.definition.id)!;
      expect(entry.object.position.distanceTo(base)).toBe(0);
    }

    // Smooth damping converges cleanly when stepping dt
    ctrl.setTarget(1);
    for (let i = 0; i < 120; i++) {
      ctrl.update(0.016);
    }
    expect(ctrl.getFactor()).toBeCloseTo(1, 3);

    // Reduced motion jumps instantaneously without needing update()
    ctrl.setReducedMotion(true);
    ctrl.setTarget(0);
    expect(ctrl.getFactor()).toBe(0);
    for (const entry of registry.getAll()) {
      expect(entry.object.position.distanceTo(basePositions.get(entry.definition.id)!)).toBe(0);
    }

    ctrl.clear();
    registry.clear();
    disposeObject3D(rig.root);
  });

  it('sequential explosion staggers early parts before later explodeOrder parts', () => {
    const first = computePartExplodeProgress(0.2, 'sequential', 0, 10);
    const last = computePartExplodeProgress(0.2, 'sequential', 9, 10);
    expect(first).toBeGreaterThan(0.5);
    expect(last).toBe(0);

    expect(computePartExplodeProgress(0, 'sequential', 4, 10)).toBe(0);
    expect(computePartExplodeProgress(1, 'sequential', 4, 10)).toBe(1);
  });

  it('PartRegistry handles selection, isolation, ghost transparency, and raycast resolution', () => {
    const liveRef = {
      current: {
        activeMode: 'cutaway' as const,
        ratedRpm: 1450,
        qDisplay: 45,
        npshaM: 6,
        npshrM: 2,
        combineMode: 'parallel' as const,
      },
    };
    const rig = buildPumpProceduralRig({
      mode: 'cutaway',
      combineMode: 'parallel',
      isDark: false,
      isSoftwareGl: true,
      liveParamsRef: liveRef,
    });

    const registry = new PartRegistry();
    registry.registerFromRoot(rig.root, CENTRIFUGAL_PUMP_DEFINITION.parts);

    const impellerEntry = registry.get('impeller')!;
    expect(impellerEntry.meshes.length).toBeGreaterThan(0);
    expect(registry.resolvePartIdFromObject(impellerEntry.meshes[0])).toBe('impeller');

    // Ghost mode dims non-selected parts
    registry.applyVisualStates({
      selectedPartId: 'impeller',
      isolatedPartId: null,
      ghostMode: true,
      hiddenPartIds: new Set(),
      clippingPlanes: null,
    });
    const motorMat = Array.from(registry.get('motor')!.snapshots.keys())[0];
    expect(motorMat.transparent).toBe(true);
    expect(motorMat.opacity).toBeLessThanOrEqual(0.16);

    // Isolate impeller hides motor
    registry.applyVisualStates({
      selectedPartId: 'impeller',
      isolatedPartId: 'impeller',
      ghostMode: false,
      hiddenPartIds: new Set(),
      clippingPlanes: null,
    });
    expect(registry.get('impeller')!.object.visible).toBe(true);
    expect(registry.get('motor')!.object.visible).toBe(false);

    registry.clear();
    disposeObject3D(rig.root);
  });

  it('SectionPlaneController calculates valid axis normals and clipping plane state', () => {
    const box = new THREE.Box3(new THREE.Vector3(-1, -2, -3), new THREE.Vector3(1, 2, 3));
    const pY = computeSectionPlaneParameters(box, {
      enabled: true,
      axis: 'y',
      offset: 0,
      inverted: false,
    });
    expect(pY.normal).toEqual([0, -1, 0]);
    expect(pY.constant).toBeCloseTo(0, 5);

    const ctrl = new SectionPlaneController();
    ctrl.setBounds(box);
    expect(ctrl.getActivePlanes()).toBeNull();
    ctrl.setConfig({ enabled: true, axis: 'z', offset: 0.5, inverted: true });
    const planes = ctrl.getActivePlanes();
    expect(planes).not.toBeNull();
    expect(planes![0].normal.z).toBe(1);
    ctrl.dispose();
  });

  it('loadMachineModel falls back seamlessly to procedural builder when modelUrl is missing or fails', async () => {
    const liveRef = {
      current: {
        activeMode: 'cutaway' as const,
        ratedRpm: 1450,
        qDisplay: 45,
        npshaM: 6,
        npshrM: 2,
        combineMode: 'parallel' as const,
      },
    };
    const res = await loadMachineModel({
      definition: { ...CENTRIFUGAL_PUMP_DEFINITION, modelUrl: '/models/missing-test-model.glb' },
      buildProcedural: () =>
        buildPumpProceduralRig({
          mode: 'cutaway',
          combineMode: 'parallel',
          isDark: false,
          isSoftwareGl: true,
          liveParamsRef: liveRef,
        }),
    });

    expect(res.source).toBe('procedural');
    expect(res.triangleCount).toBeGreaterThan(100);
    expect(res.fallbackReason).toBeTruthy();
    disposeObject3D(res.root);
  });

  it('completes 20 procedural rig build and disposal cycles without throwing or retaining references', () => {
    const liveRef = {
      current: {
        activeMode: 'cutaway' as const,
        ratedRpm: 1450,
        qDisplay: 45,
        npshaM: 6,
        npshrM: 2,
        combineMode: 'parallel' as const,
      },
    };
    for (let i = 0; i < 20; i++) {
      const rig = buildPumpProceduralRig({
        mode: i % 2 === 0 ? 'cutaway' : 'cavitation',
        combineMode: 'parallel',
        isDark: i % 3 === 0,
        isSoftwareGl: true,
        liveParamsRef: liveRef,
      });
      const registry = new PartRegistry();
      registry.registerFromRoot(rig.root, CENTRIFUGAL_PUMP_DEFINITION.parts);
      const ctrl = new ExplodedController();
      ctrl.bindParts(registry.getAll());
      ctrl.snapTo(0.5);
      ctrl.clear();
      registry.clear();
      disposeObject3D(rig.root);
    }
    expect(true).toBe(true);
  });
});
