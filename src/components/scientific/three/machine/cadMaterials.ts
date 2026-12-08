import * as THREE from 'three';

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDataTexture(
  width: number,
  height: number,
  fillPixel: (x: number, y: number, rand: () => number) => [number, number, number, number],
  seed: number,
  options?: {
    repeatX?: number;
    repeatY?: number;
    srgb?: boolean;
  }
): THREE.DataTexture {
  const data = new Uint8Array(width * height * 4);
  const rand = mulberry32(seed);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const [r, g, b, a] = fillPixel(x, y, rand);
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (options?.repeatX || options?.repeatY) {
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.colorSpace = options?.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tileable sand-cast iron pebble bump & subtle roughness texture (pure Node-safe DataTexture).
 */
export function createCastIronBumpMap(): THREE.DataTexture {
  const size = 96;
  const rand = mulberry32(4109);
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) {
    grid[i] = rand();
  }
  const sampleSmooth = (x: number, y: number): number => {
    let acc = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = (x + dx + size) % size;
        const yy = (y + dy + size) % size;
        const w = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
        acc += grid[yy * size + xx] * w;
      }
    }
    return acc / 16;
  };

  return makeDataTexture(
    size,
    size,
    (x, y) => {
      const coarse = sampleSmooth(x, y);
      const fine = grid[y * size + x];
      const v = Math.max(0, Math.min(255, Math.round((0.68 * coarse + 0.32 * fine) * 255)));
      return [v, v, v, 255];
    },
    1024,
    { repeatX: 3, repeatY: 3 }
  );
}

/**
 * Tileable brushed metal anisotropic micro-streak bump map.
 */
export function createBrushedMetalBumpMap(vertical = false): THREE.DataTexture {
  const size = 96;
  const rand = mulberry32(vertical ? 7713 : 3391);
  const lineVals = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    lineVals[i] = 0.35 + 0.65 * rand();
  }
  return makeDataTexture(
    size,
    size,
    (x, y, r) => {
      const idx = vertical ? x : y;
      const streak = lineVals[idx];
      const grain = 0.85 * streak + 0.15 * r();
      const v = Math.max(0, Math.min(255, Math.round(grain * 255)));
      return [v, v, v, 255];
    },
    vertical ? 881 : 557,
    { repeatX: 2, repeatY: 2 }
  );
}

/**
 * Fine CNC lathe turning concentric groove map for turned bronze & stainless parts.
 */
export function createTurnedLatheBumpMap(): THREE.DataTexture {
  const size = 96;
  return makeDataTexture(
    size,
    size,
    (_x, y, r) => {
      const wave = 0.5 + 0.4 * Math.sin((y / size) * Math.PI * 36) + 0.1 * r();
      const v = Math.max(0, Math.min(255, Math.round(wave * 255)));
      return [v, v, v, 255];
    },
    9091,
    { repeatX: 2, repeatY: 4 }
  );
}

/**
 * Soft radial gradient DataTexture for realistic grounded ambient contact shadows on studio floors.
 */
export function createRadialContactShadowTexture(isDark: boolean): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const shade = isDark ? 2 : 15;
  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const r = Math.min(1, Math.hypot(nx, ny));
      const falloff = Math.pow(1 - r, 2.2);
      const alpha = Math.round(falloff * (isDark ? 190 : 125));
      const idx = (y * size + x) * 4;
      data[idx] = shade;
      data[idx + 1] = shade + 4;
      data[idx + 2] = shade + 12;
      data[idx + 3] = alpha;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface IndustrialMaterialLibrary {
  castIron: THREE.MeshPhysicalMaterial;
  forgedSteel: THREE.MeshPhysicalMaterial;
  stainless: THREE.MeshPhysicalMaterial;
  titanium: THREE.MeshPhysicalMaterial;
  aluminum: THREE.MeshPhysicalMaterial;
  bronze: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshPhysicalMaterial;
  copper: THREE.MeshPhysicalMaterial;
  motorEnamel: THREE.MeshPhysicalMaterial;
  ceramic: THREE.MeshPhysicalMaterial;
  epdm: THREE.MeshPhysicalMaterial;
  gasket: THREE.MeshPhysicalMaterial;
  valveSteel: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  dangerGlass: THREE.MeshPhysicalMaterial;
  faultGlow: THREE.MeshPhysicalMaterial;
}

export function createIndustrialMaterials(options: {
  isDark: boolean;
  isSoftwareGl?: boolean;
}): IndustrialMaterialLibrary {
  const { isDark } = options;
  const castBump = createCastIronBumpMap();
  const brushedBump = createBrushedMetalBumpMap(false);
  const latheBump = createTurnedLatheBumpMap();

  return {
    castIron: new THREE.MeshPhysicalMaterial({
      color: 0x283548,
      metalness: 0.72,
      roughness: 0.56,
      bumpMap: castBump,
      bumpScale: 0.012,
      roughnessMap: castBump,
      clearcoat: 0.16,
      clearcoatRoughness: 0.45,
      envMapIntensity: 1.05,
    }),
    forgedSteel: new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.25,
      bumpMap: brushedBump,
      bumpScale: 0.005,
      anisotropy: 0.75,
      clearcoat: 0.12,
      clearcoatRoughness: 0.3,
      envMapIntensity: 1.15,
    }),
    stainless: new THREE.MeshPhysicalMaterial({
      color: 0xbac4cf,
      metalness: 0.94,
      roughness: 0.18,
      bumpMap: latheBump,
      bumpScale: 0.004,
      anisotropy: 0.84,
      anisotropyRotation: Math.PI / 2,
      clearcoat: 0.18,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    }),
    titanium: new THREE.MeshPhysicalMaterial({
      color: 0x8f9aa8,
      metalness: 0.92,
      roughness: 0.22,
      bumpMap: brushedBump,
      bumpScale: 0.004,
      anisotropy: 0.78,
      envMapIntensity: 1.18,
    }),
    aluminum: new THREE.MeshPhysicalMaterial({
      color: 0xd8e0ea,
      metalness: 0.86,
      roughness: 0.24,
      bumpMap: brushedBump,
      bumpScale: 0.004,
      anisotropy: 0.7,
      envMapIntensity: 1.15,
    }),
    bronze: new THREE.MeshPhysicalMaterial({
      color: 0xd98626,
      metalness: 0.88,
      roughness: 0.23,
      bumpMap: latheBump,
      bumpScale: 0.005,
      anisotropy: 0.76,
      clearcoat: 0.18,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.2,
      side: THREE.DoubleSide,
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xeab308,
      metalness: 0.88,
      roughness: 0.24,
      bumpMap: latheBump,
      bumpScale: 0.003,
      envMapIntensity: 1.18,
    }),
    copper: new THREE.MeshPhysicalMaterial({
      color: 0xc86d3b,
      metalness: 0.9,
      roughness: 0.21,
      bumpMap: latheBump,
      bumpScale: 0.003,
      envMapIntensity: 1.2,
    }),
    motorEnamel: new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      metalness: 0.36,
      roughness: 0.26,
      bumpMap: castBump,
      bumpScale: 0.005,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2,
    }),
    ceramic: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.06,
      roughness: 0.14,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }),
    epdm: new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      metalness: 0.04,
      roughness: 0.82,
    }),
    gasket: new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      metalness: 0.05,
      roughness: 0.74,
    }),
    valveSteel: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.15,
      anisotropy: 0.8,
      envMapIntensity: 1.25,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x7dd3fc : 0x93c5fd,
      transparent: true,
      opacity: isDark ? 0.22 : 0.26,
      roughness: 0.07,
      metalness: 0.08,
      ior: 1.52,
      reflectivity: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    dangerGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.24,
      roughness: 0.09,
      metalness: 0.08,
      ior: 1.5,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    faultGlow: new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.42,
      metalness: 0.42,
      roughness: 0.34,
      clearcoat: 0.25,
    }),
  };
}
