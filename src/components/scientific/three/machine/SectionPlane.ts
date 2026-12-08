import * as THREE from 'three';

export type SectionAxis = 'x' | 'y' | 'z';

export interface SectionPlaneConfig {
  enabled: boolean;
  axis: SectionAxis;
  /** Normalized slice position in [-1, 1] across the model bounding box */
  offset: number;
  inverted: boolean;
}

const _normal = new THREE.Vector3();

/**
 * Pure calculation of clipping plane normal and constant from a model bounding box.
 */
export function computeSectionPlaneParameters(
  bounds: THREE.Box3,
  config: SectionPlaneConfig
): { normal: [number, number, number]; constant: number } {
  const sign = config.inverted ? -1 : 1;
  const nx = config.axis === 'x' ? -sign : 0;
  const ny = config.axis === 'y' ? -sign : 0;
  const nz = config.axis === 'z' ? -sign : 0;

  const t = (Math.max(-1, Math.min(1, config.offset)) + 1) * 0.5;
  const minVal = bounds.min[config.axis];
  const maxVal = bounds.max[config.axis];
  const pad = Math.max(0.05, (maxVal - minVal) * 0.08);
  const coord = THREE.MathUtils.lerp(minVal - pad, maxVal + pad, t);

  // Plane equation: n . p + constant >= 0
  // When normal = -sign * e_axis, keeping p_axis <= coord means constant = sign * coord
  return {
    normal: [nx, ny, nz],
    constant: sign * coord,
  };
}

/**
 * Manages the WebGL `THREE.Plane` clipping slice and optional wireframe guide frame.
 */
export class SectionPlaneController {
  readonly plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  private bounds = new THREE.Box3(new THREE.Vector3(-1.5, -1.5, -1.5), new THREE.Vector3(1.5, 1.5, 1.5));
  private config: SectionPlaneConfig = {
    enabled: false,
    axis: 'x',
    offset: 0,
    inverted: false,
  };
  private helperMesh: THREE.Mesh | null = null;
  private helperGeo: THREE.PlaneGeometry | null = null;
  private helperMat: THREE.MeshBasicMaterial | null = null;

  setBounds(box: THREE.Box3): void {
    if (!box.isEmpty()) {
      this.bounds.copy(box);
    }
    this.sync();
  }

  attachHelperTo(scene: THREE.Scene): void {
    if (this.helperMesh) return;
    this.helperGeo = new THREE.PlaneGeometry(3.2, 3.2);
    this.helperMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.helperMesh = new THREE.Mesh(this.helperGeo, this.helperMat);
    this.helperMesh.visible = this.config.enabled;
    scene.add(this.helperMesh);
    this.sync();
  }

  setConfig(next: SectionPlaneConfig): void {
    this.config = { ...next };
    this.sync();
  }

  getActivePlanes(): THREE.Plane[] | null {
    return this.config.enabled ? [this.plane] : null;
  }

  private sync(): void {
    const params = computeSectionPlaneParameters(this.bounds, this.config);
    _normal.set(params.normal[0], params.normal[1], params.normal[2]);
    this.plane.set(_normal, params.constant);

    if (this.helperMesh) {
      this.helperMesh.visible = this.config.enabled;
      const center = this.bounds.getCenter(new THREE.Vector3());
      const coord = this.config.inverted ? params.constant * -1 : params.constant;
      this.helperMesh.position.copy(center);
      this.helperMesh.rotation.set(0, 0, 0);
      if (this.config.axis === 'x') {
        this.helperMesh.position.x = coord;
        this.helperMesh.rotation.y = Math.PI / 2;
      } else if (this.config.axis === 'y') {
        this.helperMesh.position.y = coord;
        this.helperMesh.rotation.x = Math.PI / 2;
      } else {
        this.helperMesh.position.z = coord;
      }
    }
  }

  dispose(): void {
    if (this.helperMesh && this.helperMesh.parent) {
      this.helperMesh.parent.remove(this.helperMesh);
    }
    this.helperGeo?.dispose();
    this.helperMat?.dispose();
    this.helperMesh = null;
    this.helperGeo = null;
    this.helperMat = null;
  }
}
