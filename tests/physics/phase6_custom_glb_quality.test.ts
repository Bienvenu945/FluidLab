import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  collectNormalizedGlbPartNodes,
  computeAutoExplodeForNodes,
  inferPartGroupFromName,
  normalizeAndCenterGlbScene,
} from '../../src/components/scientific/three/machine/autoExplodeGlb';
import { ExplodedController } from '../../src/components/scientific/three/machine/ExplodedController';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import { MACHINE_CATALOG } from '../../src/data/machines/catalog';
import { TRANSLATIONS } from '../../src/i18n/translations';
import { MachinePart } from '../../src/physics/types';
import {
  deleteCustomGlbModel,
  exportCustomMachineConfigJson,
  getCustomGlbBuffer,
  listCustomGlbModels,
  MAX_CUSTOM_GLB_BYTES,
  parseCustomMachineConfigJson,
  RECOMMENDED_CUSTOM_GLB_BYTES,
  saveCustomGlbModel,
  validateGlbBinaryBuffer,
} from '../../src/services/storage/customGlbStore';

function buildMinimalGlbHeader(declaredLength: number, totalBytes = declaredLength): ArrayBuffer {
  const buf = new ArrayBuffer(totalBytes);
  const view = new DataView(buf);
  view.setUint32(0, 0x46546c67, true); // "glTF"
  view.setUint32(4, 2, true); // version 2
  view.setUint32(8, declaredLength, true);
  return buf;
}

describe('Phase 6 — Import .glb, éclatement automatique, catalogue, i18n et qualité', () => {
  it('valide l’en-tête binaire .glb v2 et les plafonds 5 Mo / 15 Mo', () => {
    const tooSmall = new ArrayBuffer(8);
    expect(validateGlbBinaryBuffer(tooSmall).valid).toBe(false);

    const badMagic = new ArrayBuffer(64);
    expect(validateGlbBinaryBuffer(badMagic).valid).toBe(false);

    const validSmall = buildMinimalGlbHeader(1024);
    const resSmall = validateGlbBinaryBuffer(validSmall);
    expect(resSmall.valid).toBe(true);
    expect(resSmall.warnings).toHaveLength(0);

    const largeWarning = buildMinimalGlbHeader(RECOMMENDED_CUSTOM_GLB_BYTES + 1024);
    const resLarge = validateGlbBinaryBuffer(largeWarning);
    expect(resLarge.valid).toBe(true);
    expect(resLarge.warnings.length).toBeGreaterThan(0);

    const overMax = new ArrayBuffer(MAX_CUSTOM_GLB_BYTES + 16);
    expect(validateGlbBinaryBuffer(overMax).valid).toBe(false);
  });

  it('normalise un assemblage CAO en millimètres avec rotation parente et calcule l’éclatement automatique radial & axial', () => {
    // Simule un assemblage SolidWorks en mm (1200 mm) avec groupe pivoté de -90° sur X
    const rawScene = new THREE.Group();
    const cadPivot = new THREE.Group();
    cadPivot.rotation.x = -Math.PI / 2;
    rawScene.add(cadPivot);

    const partPositions: Array<[string, [number, number, number]]> = [
      ['Volute_Spirale', [0, 0, 0]],
      ['Roue_Centrifuge', [0, 0, 120]],
      ['Bride_Aspiration', [0, 0, 420]],
      ['Bride_Refoulement', [350, 260, 0]],
      ['Garniture_Mecanique', [0, 0, -240]],
      ['Palier_Roulements', [0, 0, -520]],
    ];

    for (const [name, pos] of partPositions) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(120, 120, 120),
        new THREE.MeshStandardMaterial()
      );
      mesh.name = name;
      mesh.position.set(pos[0], pos[1], pos[2]);
      cadPivot.add(mesh);
    }

    const normalized = normalizeAndCenterGlbScene(rawScene);
    const box = new THREE.Box3().setFromObject(normalized);
    const size = new THREE.Vector3();
    box.getSize(size);
    expect(Math.max(size.x, size.y, size.z)).toBeCloseTo(2.4, 2);

    const discovered = collectNormalizedGlbPartNodes(normalized);
    expect(discovered).toHaveLength(6);

    const initial = discovered.map((d, idx) => ({
      node: d.node,
      part: {
        id: d.id,
        labelFr: d.rawLabel,
        role: 'Test',
        group: inferPartGroupFromName(d.rawLabel),
        meshName: d.assignedNodeName,
        explodeVector: [0, 0, 1] as [number, number, number],
        explodeDistance: 0.5,
        explodeOrder: idx + 1,
      } satisfies MachinePart,
    }));

    expect(initial[1].part.group).toBe('rotor');
    expect(initial[4].part.group).toBe('seal');
    expect(initial[5].part.group).toBe('bearing');

    for (const strategy of ['auto', 'radial', 'axial_z', 'axial_y'] as const) {
      const computed = computeAutoExplodeForNodes(normalized, initial, strategy);
      expect(computed).toHaveLength(6);

      const registry = new PartRegistry();
      registry.registerFromRoot(normalized, computed);
      expect(registry.getRegisteredIds()).toHaveLength(6);

      const controller = new ExplodedController();
      controller.bindParts(registry.getAll());
      controller.snapTo(1);

      const explodedPos = registry.get('bride_aspiration')!.object.position.clone();
      const basePos = registry.get('bride_aspiration')!.basePosition;
      expect(explodedPos.distanceTo(basePos)).toBeGreaterThan(0.1);

      controller.snapTo(0);
      expect(registry.get('bride_aspiration')!.object.position.distanceTo(basePos)).toBeLessThan(
        1e-6
      );
      registry.clear();
      controller.clear();
    }
  });

  it('persiste les modèles .glb, exporte/importe la config JSON et bloque la pollution de prototype', async () => {
    const buf = buildMinimalGlbHeader(256);
    const now = new Date().toISOString();
    const record = {
      id: 'custom_test_1',
      name: 'Pompe utilisateur test',
      fileName: 'pompe_test.glb',
      family: 'pump' as const,
      description: 'Test unitaire',
      byteLength: 256,
      triangleCount: 1200,
      meshCount: 2,
      explodeStrategy: 'radial' as const,
      warnings: [],
      createdAt: now,
      updatedAt: now,
      definition: {
        id: 'custom_test_1',
        family: 'pump' as const,
        type: 'custom_glb',
        labelFr: 'Pompe utilisateur test',
        parts: [
          {
            id: 'impeller',
            labelFr: 'Roue principale',
            role: 'Transfert énergie',
            group: 'rotor' as const,
            meshName: 'PART_impeller',
            explodeVector: [0, 0, 1] as [number, number, number],
            explodeDistance: 0.8,
            explodeOrder: 1,
          },
        ],
        hotspots: [{ partId: 'impeller', textFr: '1. Roue principale' }],
      },
    };

    await saveCustomGlbModel(record, buf);
    const listed = await listCustomGlbModels();
    expect(listed.some((m) => m.id === 'custom_test_1')).toBe(true);
    const loadedBuf = await getCustomGlbBuffer('custom_test_1');
    expect(loadedBuf?.byteLength).toBe(256);

    const exportedJson = exportCustomMachineConfigJson(record);
    const reimported = parseCustomMachineConfigJson(exportedJson);
    expect(reimported?.name).toBe('Pompe utilisateur test');
    expect(reimported?.parts[0].explodeDistance).toBe(0.8);

    const maliciousJson =
      '{"name":"X","__proto__":{"polluted":true},"parts":[{"id":"a","labelFr":"A"}]}';
    const safeParsed = parseCustomMachineConfigJson(maliciousJson);
    expect(safeParsed).not.toBeNull();
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();

    await deleteCustomGlbModel('custom_test_1');
    const afterDelete = await listCustomGlbModels();
    expect(afterDelete.some((m) => m.id === 'custom_test_1')).toBe(false);
  });

  it('garantit la parité FR/EN de la structure i18n et la couverture complète du catalogue (10 machines)', () => {
    expect(Object.keys(TRANSLATIONS.fr.sections)).toEqual(
      Object.keys(TRANSLATIONS.en.sections)
    );
    expect(Object.keys(TRANSLATIONS.fr.models)).toEqual(
      Object.keys(TRANSLATIONS.en.models)
    );

    expect(MACHINE_CATALOG).toHaveLength(10);
    const families = new Set(MACHINE_CATALOG.map((m) => m.family));
    expect(families.has('pump')).toBe(true);
    expect(families.has('turbine')).toBe(true);
    expect(families.has('compressor')).toBe(true);
  });
});
