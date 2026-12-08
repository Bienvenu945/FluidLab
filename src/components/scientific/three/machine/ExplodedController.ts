import * as THREE from 'three';
import { RegisteredPart } from './PartRegistry';

export type ExplodeMode = 'simultaneous' | 'sequential';

interface ExplodableEntry {
  partId: string;
  object: THREE.Object3D;
  basePosition: THREE.Vector3;
  direction: THREE.Vector3;
  distance: number;
  order: number;
}

const _offset = new THREE.Vector3();

/**
 * Pure interpolation helper: computes the [0, 1] displacement progress of a part
 * given global slider factor `factor`, its rank `rank` (0-based in sorted distinct orders),
 * and `totalRanks`. Uses slight overlap in sequential mode for fluid assembly motion while
 * guaranteeing exact 0 at factor <= 0 and exact 1 at factor >= 1.
 */
export function computePartExplodeProgress(
  factor: number,
  mode: ExplodeMode,
  rank: number,
  totalRanks: number
): number {
  const f = Math.max(0, Math.min(1, factor));
  if (f <= 0) return 0;
  if (f >= 1) return 1;
  if (mode === 'simultaneous' || totalRanks <= 1) {
    return f;
  }

  const windowSpan = 1 / totalRanks;
  const overlap = windowSpan * 0.22;
  const start = Math.max(0, rank * windowSpan - (rank > 0 ? overlap * 0.5 : 0));
  const end = Math.min(1, (rank + 1) * windowSpan + (rank < totalRanks - 1 ? overlap * 0.5 : 0));
  if (end <= start) return f >= start ? 1 : 0;
  const local = (f - start) / (end - start);
  const clamped = Math.max(0, Math.min(1, local));
  // Smoothstep easing inside the part's sequential window
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Computes exact local offset vector for a part at progress `p` in [0, 1].
 */
export function computeExplodeDisplacement(
  explodeVector: [number, number, number],
  explodeDistance: number,
  progress: number,
  out: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  out.set(explodeVector[0], explodeVector[1], explodeVector[2]);
  if (out.lengthSq() > 1e-12) {
    out.normalize();
  }
  return out.multiplyScalar(explodeDistance * Math.max(0, Math.min(1, progress)));
}

/**
 * Drives exploded-view displacement (0 -> 1) in simultaneous or sequential order
 * with exponential damping and guaranteed exact return to assembled origin at factor 0.
 */
export class ExplodedController {
  private parts: ExplodableEntry[] = [];
  private distinctOrders: number[] = [];
  private currentFactor = 0;
  private targetFactor = 0;
  private mode: ExplodeMode = 'simultaneous';
  private reducedMotion = false;

  bindParts(registeredParts: RegisteredPart[]): void {
    const orderSet = new Set<number>();
    this.parts = registeredParts.map((entry) => {
      const dir = new THREE.Vector3(
        entry.definition.explodeVector[0],
        entry.definition.explodeVector[1],
        entry.definition.explodeVector[2]
      );
      if (dir.lengthSq() > 1e-12) {
        dir.normalize();
      }
      orderSet.add(entry.definition.explodeOrder);
      return {
        partId: entry.definition.id,
        object: entry.object,
        basePosition: entry.basePosition.clone(),
        direction: dir,
        distance: Math.max(0, entry.definition.explodeDistance),
        order: entry.definition.explodeOrder,
      };
    });
    this.distinctOrders = Array.from(orderSet).sort((a, b) => a - b);
    this.applyFactorImmediate(this.currentFactor);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced && Math.abs(this.currentFactor - this.targetFactor) > 1e-5) {
      this.applyFactorImmediate(this.targetFactor);
    }
  }

  setMode(mode: ExplodeMode): void {
    this.mode = mode;
    if (this.reducedMotion) {
      this.applyFactorImmediate(this.targetFactor);
    }
  }

  setTarget(factor: number): void {
    this.targetFactor = Math.max(0, Math.min(1, factor));
    if (this.reducedMotion) {
      this.applyFactorImmediate(this.targetFactor);
    }
  }

  snapTo(factor: number): void {
    const clamped = Math.max(0, Math.min(1, factor));
    this.targetFactor = clamped;
    this.applyFactorImmediate(clamped);
  }

  getFactor(): number {
    return this.currentFactor;
  }

  getTarget(): number {
    return this.targetFactor;
  }

  /**
   * Advances smooth interpolation by `dt` seconds. Returns true while still animating.
   */
  update(dt: number): boolean {
    if (this.reducedMotion) {
      if (Math.abs(this.currentFactor - this.targetFactor) > 1e-6) {
        this.applyFactorImmediate(this.targetFactor);
      }
      return false;
    }

    const diff = Math.abs(this.currentFactor - this.targetFactor);
    if (diff < 1e-4) {
      if (this.currentFactor !== this.targetFactor) {
        this.applyFactorImmediate(this.targetFactor);
      }
      return false;
    }

    const next = THREE.MathUtils.damp(this.currentFactor, this.targetFactor, 9.5, Math.max(0.001, dt));
    this.applyFactorImmediate(Math.abs(next - this.targetFactor) < 2e-4 ? this.targetFactor : next);
    return Math.abs(this.currentFactor - this.targetFactor) >= 1e-4;
  }

  private applyFactorImmediate(factor: number): void {
    this.currentFactor = Math.max(0, Math.min(1, factor));
    const totalRanks = Math.max(1, this.distinctOrders.length);

    for (let i = 0; i < this.parts.length; i++) {
      const entry = this.parts[i];
      if (this.currentFactor <= 0) {
        // Exact return to assembled base position at factor 0
        entry.object.position.copy(entry.basePosition);
        continue;
      }

      const rank = Math.max(0, this.distinctOrders.indexOf(entry.order));
      const p = computePartExplodeProgress(this.currentFactor, this.mode, rank, totalRanks);
      _offset.copy(entry.direction).multiplyScalar(entry.distance * p);
      entry.object.position.copy(entry.basePosition).add(_offset);
    }
  }

  clear(): void {
    this.applyFactorImmediate(0);
    this.parts = [];
    this.distinctOrders = [];
    this.currentFactor = 0;
    this.targetFactor = 0;
  }
}
