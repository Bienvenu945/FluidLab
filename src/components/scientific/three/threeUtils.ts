import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Probes the active WebGL2 renderer string for software rasterizers (SwiftShader, llvmpipe, WARP).
 * Only used to scale GPU cost (antialias, pixelRatio, shadows, transmission, loop pacing),
 * never to alter scene geometry or UI layout.
 */
export function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createFluidRenderer(
  width: number,
  height: number,
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.max(1, width), Math.max(1, height), false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function setupStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();
  return envTex;
}

/**
 * Paces software WebGL render loops via WebGL2 fence sync + 80ms rest so headless/VDI threads
 * never starve UI interaction or screenshot capture.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    const t = window.setTimeout(cb, 80);
    registerTimer(t);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  if (!sync) {
    const t = window.setTimeout(cb, 80);
    registerTimer(t);
    return;
  }
  let attempts = 0;
  const poll = () => {
    attempts += 1;
    const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (status === gl.UNSIGNALED && attempts < 25) {
      const t = window.setTimeout(poll, 5);
      registerTimer(t);
    } else {
      gl.deleteSync(sync);
      const t = window.setTimeout(cb, 80);
      registerTimer(t);
    }
  };
  const t = window.setTimeout(poll, 5);
  registerTimer(t);
}

/**
 * Recursively disposes geometries, materials, and textures owned by an Object3D subtree.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => disposeMaterial(m));
    } else if (mat) {
      disposeMaterial(mat);
    }
  });
}

function disposeMaterial(mat: THREE.Material): void {
  const record = mat as unknown as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const val = record[key];
    if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
      (val as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

/**
 * Maps a normalized [0, 1] scalar (e.g. pressure or efficiency) to a scientific colormap:
 * 0.0 -> deep navy/cyan -> emerald -> amber -> 1.0 crimson/coral.
 */
export function sampleHydraulicColor(t: number, out: THREE.Color): THREE.Color {
  const u = Math.max(0, Math.min(1, t));
  if (u < 0.33) {
    const k = u / 0.33;
    out.setRGB(0.05 + 0.03 * k, 0.28 + 0.44 * k, 0.72 + 0.22 * k);
  } else if (u < 0.66) {
    const k = (u - 0.33) / 0.33;
    out.setRGB(0.08 + 0.82 * k, 0.72 + 0.08 * k, 0.94 - 0.72 * k);
  } else {
    const k = (u - 0.66) / 0.34;
    out.setRGB(0.9 + 0.05 * k, 0.8 - 0.56 * k, 0.22 - 0.08 * k);
  }
  return out;
}
