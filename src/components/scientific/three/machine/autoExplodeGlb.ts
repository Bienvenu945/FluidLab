import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  MachineDefinition,
  MachineFamily,
  MachineHotspot,
  MachinePart,
  MachinePartGroup,
} from '../../../../physics/types';
import {
  AutoExplodeStrategy,
  CustomGlbModelRecord,
  MAX_CUSTOM_GLB_TRIANGLES,
  RECOMMENDED_CUSTOM_GLB_TRIANGLES,
  validateGlbBinaryBuffer,
} from '../../../../services/storage/customGlbStore';

function countObjectTriangles(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geo = mesh.geometry;
    if (geo.index) {
      count += geo.index.count / 3;
    } else if (geo.attributes.position) {
      count += geo.attributes.position.count / 3;
    }
  });
  return Math.round(count);
}

function resolveLocalDracoPath(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}decoders/draco/`;
}

function slugifyPartId(raw: string, fallbackIdx: number): string {
  const cleaned = raw
    .replace(/^PART_/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return cleaned || `part_${fallbackIdx}`;
}

function formatReadablePartLabel(rawName: string, idx: number): string {
  const stripped = rawName
    .replace(/^PART_/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped) return `Pièce n° ${idx}`;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

export function inferPartGroupFromName(name: string): MachinePartGroup {
  const lower = name.toLowerCase();
  if (/(seal|joint|garniture|gasket|o_ring|oring|ring|bague|etanche|labyrinth)/.test(lower)) {
    return 'seal';
  }
  if (/(bearing|palier|roulement|butee|bushing)/.test(lower)) {
    return 'bearing';
  }
  if (/(nut|ecrou|bolt|boulon|clavette|key|fastener|pin|goupille|screw_fix|vis_fix)/.test(lower)) {
    return 'fastener';
  }
  if (
    /(impeller|roue|rotor|helice|blade|pale|piston|crank|vilebrequin|bielle|shaft|arbre|runner|bucket|auget|needle|aiguille|flywheel|volant|male|female)/.test(
      lower
    )
  ) {
    return 'rotor';
  }
  if (/(stator|diffuser|diffuseur|guide_vane|directrice|stay_vane|redresseur|distribut)/.test(lower)) {
    return 'stator';
  }
  if (
    /(volute|casing|corps|cover|flasque|coude|bride|flange|bache|spiral|carter|cylinder|cylindre|head|culasse|valve|clapet|nozzle|tuyere|draft_tube|aspirateur|port|orifice)/.test(
      lower
    )
  ) {
    return 'casing';
  }
  return 'auxiliary';
}

function countObjectMeshes(obj: THREE.Object3D): number {
  let count = 0;
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) count += 1;
  });
  return count;
}

/**
 * Wraps an arbitrary loaded glTF scene inside a studio-normalized container centered at the origin
 * with max dimension ~2.4 m so mm/cm/inch/m CAD exports fit cleanly inside `MachineViewer`.
 */
export function normalizeAndCenterGlbScene(sceneRoot: THREE.Object3D): THREE.Group {
  const container = new THREE.Group();
  container.name = 'FLUIDLAB_CUSTOM_NORMALIZED_ROOT';
  container.add(sceneRoot);
  container.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(sceneRoot);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
    const scale = 2.4 / maxDim;

    sceneRoot.scale.multiplyScalar(scale);
    sceneRoot.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(sceneRoot);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    sceneRoot.position.x -= scaledCenter.x;
    sceneRoot.position.z -= scaledCenter.z;
    sceneRoot.position.y -= scaledCenter.y - 0.1;
  }

  container.updateMatrixWorld(true);
  return container;
}

/**
 * Discovers logical assembly parts inside a normalized glTF root and ensures every part node
 * carries a unique, deterministic `node.name` (`PART_...` when unnamed or duplicated) so
 * re-loading from IndexedDB always produces the exact same `PartRegistry` mapping.
 */
export function collectNormalizedGlbPartNodes(
  normalizedRoot: THREE.Group
): Array<{ node: THREE.Object3D; rawLabel: string; assignedNodeName: string; id: string }> {
  const explicitParts: THREE.Object3D[] = [];
  normalizedRoot.traverse((obj) => {
    if (obj !== normalizedRoot && obj.name.startsWith('PART_') && countObjectMeshes(obj) > 0) {
      explicitParts.push(obj);
    }
  });

  // Avoid nesting child PART_ inside parent PART_
  const explicitSet = new Set(explicitParts);
  const topExplicit = explicitParts.filter((node) => {
    let p = node.parent;
    while (p && p !== normalizedRoot) {
      if (explicitSet.has(p)) return false;
      p = p.parent;
    }
    return true;
  });

  let candidates: THREE.Object3D[] = [];
  if (topExplicit.length > 0) {
    candidates = topExplicit;
  } else {
    // Unwrap single-child pass-through wrapper groups (e.g. Scene -> RootNode -> Assembly)
    let cursor: THREE.Object3D = normalizedRoot.children[0] ?? normalizedRoot;
    let guard = 0;
    while (guard < 8) {
      guard += 1;
      const meshChildren = cursor.children.filter((c) => countObjectMeshes(c) > 0);
      if (meshChildren.length === 1 && !(meshChildren[0] as THREE.Mesh).isMesh) {
        cursor = meshChildren[0];
      } else {
        break;
      }
    }

    const directWithMeshes = cursor.children.filter((c) => countObjectMeshes(c) > 0);
    if (directWithMeshes.length >= 2) {
      candidates = directWithMeshes;
    } else {
      const leafMeshes: THREE.Mesh[] = [];
      normalizedRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          leafMeshes.push(obj as THREE.Mesh);
        }
      });
      candidates = leafMeshes.length > 0 ? leafMeshes : directWithMeshes;
    }

    // Cap overly fragmented assemblies (> 72 leaf objects) by collapsing to parent groups if possible
    if (candidates.length > 72) {
      const grouped = new Set<THREE.Object3D>();
      for (const item of candidates) {
        const target =
          item.parent && item.parent !== normalizedRoot && item.parent !== cursor
            ? item.parent
            : item;
        grouped.add(target);
      }
      candidates = Array.from(grouped).slice(0, 72);
    }
  }

  const usedIds = new Set<string>();
  const usedNames = new Set<string>();

  return candidates.map((node, index) => {
    const rawLabel = node.name?.trim() || `Pièce_${index + 1}`;
    const baseId = slugifyPartId(rawLabel, index + 1);
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId}_${suffix++}`;
    }
    usedIds.add(id);

    let assignedNodeName = node.name?.trim() || `PART_${id}`;
    if (usedNames.has(assignedNodeName)) {
      assignedNodeName = `PART_${id}`;
    }
    usedNames.add(assignedNodeName);
    node.name = assignedNodeName;

    return {
      node,
      rawLabel,
      assignedNodeName,
      id,
    };
  });
}

/**
 * Pure centroid-based direction & distance computation for auto-exploding unprepared 3D assemblies.
 * Supports `'auto'`, `'radial'`, `'axial_z'`, and `'axial_y'`, converting displacements into each
 * node parent's local coordinate space so nested SolidWorks/Fusion transforms explode accurately.
 */
export function computeAutoExplodeForNodes(
  normalizedRoot: THREE.Group,
  entries: Array<{ node: THREE.Object3D; part: MachinePart }>,
  strategy: AutoExplodeStrategy
): MachinePart[] {
  normalizedRoot.updateMatrixWorld(true);
  const assemblyBox = new THREE.Box3().setFromObject(normalizedRoot);
  const assemblyCenter = new THREE.Vector3();
  const assemblySize = new THREE.Vector3();
  assemblyBox.getCenter(assemblyCenter);
  assemblyBox.getSize(assemblySize);

  const effectiveStrategy: Exclude<AutoExplodeStrategy, 'auto'> = (() => {
    if (strategy !== 'auto') return strategy;
    if (assemblySize.z > Math.max(assemblySize.x, assemblySize.y) * 1.18) {
      return 'axial_z';
    }
    if (assemblySize.y > Math.max(assemblySize.x, assemblySize.z) * 1.18) {
      return 'axial_y';
    }
    return 'radial';
  })();

  const partBox = new THREE.Box3();
  const partCenter = new THREE.Vector3();
  const parentInv = new THREE.Matrix4();
  const localDelta4 = new THREE.Vector4();

  const metrics = entries.map((entry, idx) => {
    entry.node.updateWorldMatrix(true, true);
    partBox.setFromObject(entry.node);
    if (partBox.isEmpty()) {
      entry.node.getWorldPosition(partCenter);
    } else {
      partBox.getCenter(partCenter);
    }

    const rel = partCenter.clone().sub(assemblyCenter);
    const relLen = rel.length();
    const worldDir = new THREE.Vector3();
    let worldDist = 0.7;

    if (effectiveStrategy === 'radial') {
      if (relLen > 0.04) {
        worldDir.copy(rel).normalize();
      } else {
        const angle = idx * 2.39996; // Golden angle fallback for co-centric hubs
        worldDir.set(Math.cos(angle) * 0.45, 0.35 + (idx % 3) * 0.15, Math.sin(angle) * 0.8).normalize();
      }
      worldDist = Math.max(0.35, Math.min(1.45, 0.42 + relLen * 0.78));
    } else if (effectiveStrategy === 'axial_z') {
      const radialXY = Math.hypot(rel.x, rel.y);
      const axialMag = Math.abs(rel.z);
      const isRadialPort = radialXY > Math.max(0.28, axialMag * 1.35) && axialMag < assemblySize.z * 0.25;
      if (isRadialPort) {
        worldDir.set(rel.x, rel.y, rel.z * 0.25).normalize();
        worldDist = Math.max(0.4, Math.min(1.35, 0.48 + radialXY * 0.72));
      } else {
        const signZ = Math.abs(rel.z) > 0.02 ? Math.sign(rel.z) : idx % 2 === 0 ? 1 : -1;
        worldDir.set(rel.x * 0.18, rel.y * 0.18, signZ * 0.95).normalize();
        worldDist = Math.max(0.38, Math.min(1.55, 0.42 + axialMag * 0.92 + (idx % 4) * 0.08));
      }
    } else {
      // axial_y
      const radialXZ = Math.hypot(rel.x, rel.z);
      const axialMag = Math.abs(rel.y);
      const isRadialPort = radialXZ > Math.max(0.28, axialMag * 1.35) && axialMag < assemblySize.y * 0.25;
      if (isRadialPort) {
        worldDir.set(rel.x, rel.y * 0.25, rel.z).normalize();
        worldDist = Math.max(0.4, Math.min(1.35, 0.48 + radialXZ * 0.72));
      } else {
        const signY = Math.abs(rel.y) > 0.02 ? Math.sign(rel.y) : idx % 2 === 0 ? 1 : -1;
        worldDir.set(rel.x * 0.18, signY * 0.95, rel.z * 0.18).normalize();
        worldDist = Math.max(0.38, Math.min(1.55, 0.42 + axialMag * 0.92 + (idx % 4) * 0.08));
      }
    }

    // Transform world displacement vector into node.parent local frame
    let explodeVector: [number, number, number] = [worldDir.x, worldDir.y, worldDir.z];
    let explodeDistance = worldDist;

    if (entry.node.parent) {
      entry.node.parent.updateWorldMatrix(true, false);
      parentInv.copy(entry.node.parent.matrixWorld).invert();
      localDelta4
        .set(worldDir.x * worldDist, worldDir.y * worldDist, worldDir.z * worldDist, 0)
        .applyMatrix4(parentInv);
      const localVec = new THREE.Vector3(localDelta4.x, localDelta4.y, localDelta4.z);
      const len = localVec.length();
      if (len > 1e-6) {
        explodeDistance = Number(len.toFixed(4));
        localVec.divideScalar(len);
        explodeVector = [
          Number(localVec.x.toFixed(4)),
          Number(localVec.y.toFixed(4)),
          Number(localVec.z.toFixed(4)),
        ];
      }
    }

    return {
      idx,
      relLen,
      part: entry.part,
      explodeVector,
      explodeDistance,
    };
  });

  // Outer parts explode first (order 1..N)
  const sortedByRadius = [...metrics].sort((a, b) => b.relLen - a.relLen);
  const orderByIdx = new Map<number, number>();
  sortedByRadius.forEach((item, rank) => {
    orderByIdx.set(item.idx, rank + 1);
  });

  return metrics.map((m) => ({
    ...m.part,
    explodeVector: m.explodeVector,
    explodeDistance: m.explodeDistance,
    explodeOrder: orderByIdx.get(m.idx) ?? m.idx + 1,
  }));
}

export async function parseCustomGlbBufferToNormalizedRoot(buffer: ArrayBuffer): Promise<{
  normalizedRoot: THREE.Group;
  triangleCount: number;
  meshCount: number;
}> {
  const gltfLoader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(resolveLocalDracoPath());
  gltfLoader.setDRACOLoader(dracoLoader);
  if (MeshoptDecoder) {
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  }

  try {
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      gltfLoader.parse(buffer, '', resolve, reject);
    });
    const triangleCount = countObjectTriangles(gltf.scene);
    const meshCount = countObjectMeshes(gltf.scene);
    const normalizedRoot = normalizeAndCenterGlbScene(gltf.scene);
    return { normalizedRoot, triangleCount, meshCount };
  } finally {
    dracoLoader.dispose();
  }
}

export async function inspectAndAutoExplodeGlb(options: {
  buffer: ArrayBuffer;
  fileName: string;
  name?: string;
  family?: MachineFamily;
  strategy?: AutoExplodeStrategy;
}): Promise<{ ok: true; record: CustomGlbModelRecord } | { ok: false; error: string }> {
  const {
    buffer,
    fileName,
    name,
    family = 'pump',
    strategy = 'auto',
  } = options;

  const binCheck = validateGlbBinaryBuffer(buffer);
  if (!binCheck.valid) {
    return { ok: false, error: binCheck.error || 'Fichier .glb invalide.' };
  }

  try {
    const { normalizedRoot, triangleCount, meshCount } =
      await parseCustomGlbBufferToNormalizedRoot(buffer);

    if (meshCount === 0 || triangleCount === 0) {
      return {
        ok: false,
        error: 'Ce fichier .glb ne contient aucun maillage 3D exploitable.',
      };
    }
    if (triangleCount > MAX_CUSTOM_GLB_TRIANGLES) {
      return {
        ok: false,
        error: `Maillage trop dense (${triangleCount.toLocaleString('fr-FR')} triangles). Le maximum sécurisé pour WebGL est de ${MAX_CUSTOM_GLB_TRIANGLES.toLocaleString('fr-FR')} triangles.`,
      };
    }

    const warnings = [...binCheck.warnings];
    if (triangleCount > RECOMMENDED_CUSTOM_GLB_TRIANGLES) {
      warnings.push(
        `Nombre de triangles (${triangleCount.toLocaleString('fr-FR')}) supérieur au budget Annexe B (150 000 triangles).`
      );
    }

    const discovered = collectNormalizedGlbPartNodes(normalizedRoot);
    const initialEntries = discovered.map((item, idx) => {
      const group = inferPartGroupFromName(item.rawLabel);
      const part: MachinePart = {
        id: item.id,
        labelFr: formatReadablePartLabel(item.rawLabel, idx + 1),
        role: `Sous-ensemble CAO détecté (${item.assignedNodeName}).`,
        group,
        meshName: item.assignedNodeName,
        explodeVector: [0, 0, 1],
        explodeDistance: 0.7,
        explodeOrder: idx + 1,
        material: 'Matériau glTF importé',
      };
      return { node: item.node, part };
    });

    const parts = computeAutoExplodeForNodes(normalizedRoot, initialEntries, strategy);
    const hotspots: MachineHotspot[] = parts.slice(0, 8).map((p, idx) => ({
      partId: p.id,
      textFr: `${idx + 1}. ${p.labelFr}`,
    }));

    const cleanName =
      name?.trim() ||
      fileName
        .replace(/\.glb$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim() ||
      'Modèle CAO importé';

    const now = new Date().toISOString();
    const id = `custom_glb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const definition: MachineDefinition = {
      id,
      family,
      type: 'custom_glb',
      labelFr: cleanName,
      parts,
      hotspots,
    };

    return {
      ok: true,
      record: {
        id,
        name: cleanName,
        fileName,
        family,
        description: `Assemblage glTF binaire importé (${parts.length} pièces détectées, ${triangleCount.toLocaleString('fr-FR')} triangles).`,
        byteLength: buffer.byteLength,
        triangleCount,
        meshCount,
        explodeStrategy: strategy,
        warnings,
        createdAt: now,
        updatedAt: now,
        definition,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Erreur de lecture du modèle glTF : ${err.message}`
          : 'Impossible de décoder ce fichier .glb.',
    };
  }
}

export async function recomputeCustomModelExplodeVectors(
  buffer: ArrayBuffer,
  record: CustomGlbModelRecord,
  strategy: AutoExplodeStrategy
): Promise<CustomGlbModelRecord> {
  const { normalizedRoot } = await parseCustomGlbBufferToNormalizedRoot(buffer);
  collectNormalizedGlbPartNodes(normalizedRoot);

  const nodeByName = new Map<string, THREE.Object3D>();
  normalizedRoot.traverse((obj) => {
    if (obj.name) nodeByName.set(obj.name, obj);
  });

  const entries = record.definition.parts
    .map((part) => {
      const node = nodeByName.get(part.meshName) ?? nodeByName.get(`PART_${part.id}`);
      return node ? { node, part } : null;
    })
    .filter((x): x is { node: THREE.Object3D; part: MachinePart } => Boolean(x));

  if (entries.length === 0) {
    return { ...record, explodeStrategy: strategy };
  }

  const updatedParts = computeAutoExplodeForNodes(normalizedRoot, entries, strategy);
  const partMap = new Map(updatedParts.map((p) => [p.id, p]));

  return {
    ...record,
    explodeStrategy: strategy,
    updatedAt: new Date().toISOString(),
    definition: {
      ...record.definition,
      parts: record.definition.parts.map((p) => partMap.get(p.id) ?? p),
    },
  };
}

/**
 * Generates an unprepared multi-part centrifugal pump assembly `.glb` buffer using GLTFExporter
 * (without pre-baked explode metadata) so users and E2E tests can verify auto-explode immediately.
 */
export async function buildSamplePumpGlbBuffer(): Promise<ArrayBuffer> {
  const group = new THREE.Group();
  group.name = 'SampleCentrifugalPumpCAD';

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.35 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.28 });
  const blueCasingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.42 });
  const sealMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.2, roughness: 0.55 });

  const volute = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.22, 18, 36), blueCasingMat);
  volute.name = 'Volute_Spirale';
  group.add(volute);

  const impeller = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 24), bronzeMat);
  impeller.rotation.x = Math.PI / 2;
  impeller.name = 'Roue_Centrifuge';
  group.add(impeller);

  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 28), blueCasingMat);
  cover.rotation.x = Math.PI / 2;
  cover.position.z = 0.22;
  cover.name = 'Flasque_Aspiration';
  group.add(cover);

  const suctionFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 24), steelMat);
  suctionFlange.rotation.x = Math.PI / 2;
  suctionFlange.position.z = 0.42;
  suctionFlange.name = 'Bride_Aspiration';
  group.add(suctionFlange);

  const dischargeFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 24), steelMat);
  dischargeFlange.position.set(0.65, 0.48, 0);
  dischargeFlange.name = 'Bride_Refoulement';
  group.add(dischargeFlange);

  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 24), sealMat);
  seal.rotation.x = Math.PI / 2;
  seal.position.z = -0.22;
  seal.name = 'Garniture_Mecanique';
  group.add(seal);

  const bearingHousing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.42), steelMat);
  bearingHousing.position.z = -0.52;
  bearingHousing.name = 'Palier_Roulements';
  group.add(bearingHousing);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 20), steelMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.55;
  shaft.name = 'Arbre_Moteur';
  group.add(shaft);

  const disposeTemp = () => {
    group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry) m.geometry.dispose();
    });
    steelMat.dispose();
    bronzeMat.dispose();
    blueCasingMat.dispose();
    sealMat.dispose();
  };

  const exporter = new GLTFExporter();
  return new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      group,
      (result) => {
        disposeTemp();
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          reject(new Error('Export GLTFExporter inattendu (JSON au lieu de binaire).'));
        }
      },
      (err) => {
        disposeTemp();
        reject(err instanceof Error ? err : new Error('Échec GLTFExporter'));
      },
      { binary: true }
    );
  });
}
