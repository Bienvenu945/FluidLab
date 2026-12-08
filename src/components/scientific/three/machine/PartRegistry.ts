import * as THREE from 'three';
import { MachinePart } from '../../../../physics/types';

interface MaterialSnapshot {
  emissiveHex: number;
  emissiveIntensity: number;
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
}

export interface RegisteredPart {
  definition: MachinePart;
  object: THREE.Object3D;
  basePosition: THREE.Vector3;
  meshes: THREE.Mesh[];
  snapshots: Map<THREE.Material, MaterialSnapshot>;
}

const _box = new THREE.Box3();
const _center = new THREE.Vector3();

/**
 * Indexes `Object3D` nodes inside a machine root (glTF or procedural) by `MachinePart.id`
 * via node naming `PART_<id>` (or `part.meshName`), cloning per-part materials safely so
 * highlight, ghost transparency, visibility, and clipping planes never mutate shared presets.
 */
export class PartRegistry {
  private readonly entries = new Map<string, RegisteredPart>();
  private readonly meshToPartId = new Map<THREE.Object3D, string>();
  private readonly ownedClonedMaterials: THREE.Material[] = [];

  registerFromRoot(root: THREE.Object3D, parts: MachinePart[]): void {
    this.clear();

    const byNodeName = new Map<string, THREE.Object3D>();
    root.traverse((obj) => {
      if (obj.name) {
        byNodeName.set(obj.name, obj);
      }
    });

    for (const part of parts) {
      const target =
        byNodeName.get(part.meshName) ??
        byNodeName.get(`PART_${part.id}`) ??
        byNodeName.get(part.id);

      if (!target) continue;

      target.userData.partId = part.id;
      const meshes: THREE.Mesh[] = [];
      const snapshots = new Map<THREE.Material, MaterialSnapshot>();

      target.traverse((child) => {
        this.meshToPartId.set(child, part.id);
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        meshes.push(mesh);

        // Isolate material instances per part so ghosting/highlighting one part never affects siblings
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((mat) => this.cloneAndSnapshot(mat, snapshots));
        } else if (mesh.material) {
          mesh.material = this.cloneAndSnapshot(mesh.material, snapshots);
        }
      });

      this.entries.set(part.id, {
        definition: part,
        object: target,
        basePosition: target.position.clone(),
        meshes,
        snapshots,
      });
    }
  }

  private cloneAndSnapshot(
    source: THREE.Material,
    snapshots: Map<THREE.Material, MaterialSnapshot>
  ): THREE.Material {
    const cloned = source.clone();
    this.ownedClonedMaterials.push(cloned);
    const std = cloned as THREE.MeshStandardMaterial;
    snapshots.set(cloned, {
      emissiveHex: std.emissive ? std.emissive.getHex() : 0x000000,
      emissiveIntensity: typeof std.emissiveIntensity === 'number' ? std.emissiveIntensity : 0,
      transparent: Boolean(cloned.transparent),
      opacity: typeof cloned.opacity === 'number' ? cloned.opacity : 1,
      depthWrite: cloned.depthWrite !== false,
    });
    return cloned;
  }

  has(partId: string): boolean {
    return this.entries.has(partId);
  }

  get(partId: string): RegisteredPart | undefined {
    return this.entries.get(partId);
  }

  getAll(): RegisteredPart[] {
    return Array.from(this.entries.values());
  }

  getRegisteredIds(): string[] {
    return Array.from(this.entries.keys());
  }

  getPickableMeshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const entry of this.entries.values()) {
      for (const mesh of entry.meshes) {
        if (mesh.visible && entry.object.visible) {
          out.push(mesh);
        }
      }
    }
    return out;
  }

  resolvePartIdFromObject(obj: THREE.Object3D | null): string | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const mapped = this.meshToPartId.get(cur);
      if (mapped) return mapped;
      if (typeof cur.userData?.partId === 'string') {
        return cur.userData.partId;
      }
      if (cur.name && cur.name.startsWith('PART_')) {
        const candidate = cur.name.slice('PART_'.length);
        if (this.entries.has(candidate)) return candidate;
      }
      cur = cur.parent;
    }
    return null;
  }

  getWorldAnchor(partId: string, out: THREE.Vector3): boolean {
    const entry = this.entries.get(partId);
    if (!entry || !entry.object.visible) return false;

    entry.object.updateWorldMatrix(true, true);
    _box.setFromObject(entry.object);
    if (_box.isEmpty()) {
      entry.object.getWorldPosition(out);
      return true;
    }
    _box.getCenter(_center);
    out.copy(_center);
    return true;
  }

  applyVisualStates(options: {
    selectedPartId: string | null;
    hoveredPartId?: string | null;
    isolatedPartId: string | null;
    ghostMode: boolean;
    hiddenPartIds: ReadonlySet<string>;
    clippingPlanes: THREE.Plane[] | null;
  }): void {
    const {
      selectedPartId,
      hoveredPartId = null,
      isolatedPartId,
      ghostMode,
      hiddenPartIds,
      clippingPlanes,
    } = options;

    const focusId = isolatedPartId ?? selectedPartId;

    for (const entry of this.entries.values()) {
      const id = entry.definition.id;
      const isHidden = hiddenPartIds.has(id);
      const isIsolatedOut = isolatedPartId !== null && isolatedPartId !== id;
      entry.object.visible = !isHidden && !isIsolatedOut;

      const isSelected = selectedPartId === id;
      const isHovered = hoveredPartId === id && !isSelected;
      const shouldGhost = ghostMode && focusId !== null && id !== focusId;

      for (const [mat, snap] of entry.snapshots.entries()) {
        mat.clippingPlanes = clippingPlanes && clippingPlanes.length > 0 ? clippingPlanes : null;
        mat.clipShadows = Boolean(clippingPlanes && clippingPlanes.length > 0);

        const std = mat as THREE.MeshStandardMaterial;
        if (std.emissive) {
          if (isSelected) {
            std.emissive.setHex(0x0284c7);
            std.emissiveIntensity = 0.52;
          } else if (isHovered) {
            std.emissive.setHex(0x38bdf8);
            std.emissiveIntensity = 0.28;
          } else {
            std.emissive.setHex(snap.emissiveHex);
            std.emissiveIntensity = snap.emissiveIntensity;
          }
        }

        if (shouldGhost) {
          mat.transparent = true;
          mat.opacity = Math.min(snap.opacity, 0.16);
          mat.depthWrite = false;
        } else {
          mat.transparent = snap.transparent;
          mat.opacity = snap.opacity;
          mat.depthWrite = snap.depthWrite;
        }
        mat.needsUpdate = true;
      }
    }
  }

  clear(): void {
    for (const mat of this.ownedClonedMaterials) {
      mat.dispose();
    }
    this.ownedClonedMaterials.length = 0;
    this.entries.clear();
    this.meshToPartId.clear();
  }
}
