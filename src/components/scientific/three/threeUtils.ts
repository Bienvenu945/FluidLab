import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createRadialContactShadowTexture } from './machine/cadMaterials';

let rectAreaInitialized = false;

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
 * Configures calibrated warm/cool 3-point lighting, GPU softbox RectAreaLights,
 * horizon FogExp2, grounded matte studio floor, and soft radial contact shadow.
 */
export function setupStudioLightingAndStage(
  scene: THREE.Scene,
  options: {
    isDark: boolean;
    isSoftwareGl: boolean;
    floorY?: number;
    contactScale?: [number, number];
    gridSize?: number;
    gridDivisions?: number;
  }
): void {
  const {
    isDark,
    isSoftwareGl,
    floorY = -1.35,
    contactScale = [5.2, 5.8],
    gridSize = 18,
    gridDivisions = 24,
  } = options;

  const bgHex = isDark ? 0x09101d : 0xf1f5f9;
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(bgHex, 0.028);

  const hemi = new THREE.HemisphereLight(
    isDark ? 0xe0f2fe : 0xf8fafc,
    isDark ? 0x0b1220 : 0xcbd5e1,
    isDark ? 0.85 : 1.05
  );
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.25);
  keyLight.position.set(5.2, 7.6, 5.8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
  rimLight.position.set(-5.2, 3.4, -4.4);
  scene.add(rimLight);

  const kickerLight = new THREE.DirectionalLight(0xfef3c7, 0.42);
  kickerLight.position.set(0.5, -2.2, 4.6);
  scene.add(kickerLight);

  if (!isSoftwareGl) {
    if (!rectAreaInitialized) {
      RectAreaLightUniformsLib.init();
      rectAreaInitialized = true;
    }
    const topSoftbox = new THREE.RectAreaLight(0xffffff, 1.65, 6.0, 4.0);
    topSoftbox.position.set(0, 5.2, 1.5);
    topSoftbox.lookAt(0, 0, 0);
    scene.add(topSoftbox);

    const sideSoftbox = new THREE.RectAreaLight(0xbae6fd, 1.15, 4.0, 3.2);
    sideSoftbox.position.set(-4.6, 2.1, 2.8);
    sideSoftbox.lookAt(0, 0, 0);
    scene.add(sideSoftbox);
  }

  const floorGroup = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 20),
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x0c1424 : 0xe2e8f0,
      roughness: 0.9,
      metalness: 0.06,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  floor.receiveShadow = !isSoftwareGl;
  floorGroup.add(floor);

  const grid = new THREE.GridHelper(
    gridSize,
    gridDivisions,
    isDark ? 0x334155 : 0x94a3b8,
    isDark ? 0x172338 : 0xcbd5e1
  );
  grid.position.y = floorY + 0.008;
  floorGroup.add(grid);

  const contactTex = createRadialContactShadowTexture(isDark);
  const contactPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(contactScale[0], contactScale[1]),
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
    })
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = floorY + 0.012;
  contactPlane.renderOrder = 1;
  floorGroup.add(contactPlane);

  scene.add(floorGroup);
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
