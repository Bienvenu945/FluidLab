import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MachineDefinition } from '../../../../physics/types';
import {
  collectNormalizedGlbPartNodes,
  normalizeAndCenterGlbScene,
} from './autoExplodeGlb';

export interface ProceduralBuildOutput {
  root: THREE.Group;
  updateAnimation?: (dt: number, nowMs: number) => void;
}

export interface LoadedMachineResult {
  root: THREE.Group;
  source: 'gltf' | 'procedural';
  fallbackReason?: string;
  triangleCount: number;
  updateAnimation?: (dt: number, nowMs: number) => void;
}

function resolveLocalDracoPath(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}decoders/draco/`;
}

export function countTriangles(root: THREE.Object3D): number {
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

/**
 * Loads a machine `.glb` asset from either a user-imported IndexedDB buffer or `definition.modelUrl`
 * with local Draco & Meshopt decoders (zero CDN).
 * Automatically falls back to the deterministic procedural builder if `modelUrl` is
 * missing, unreachable offline, or fails to parse.
 */
export async function loadMachineModel(options: {
  definition: MachineDefinition;
  buildProcedural: () => ProceduralBuildOutput;
  customGlbBuffer?: ArrayBuffer | null;
  normalizeLoadedRoot?: boolean;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<LoadedMachineResult> {
  const {
    definition,
    buildProcedural,
    customGlbBuffer,
    normalizeLoadedRoot = false,
    onProgress,
    signal,
  } = options;

  if (!customGlbBuffer && !definition.modelUrl) {
    const procedural = buildProcedural();
    onProgress?.(100);
    return {
      root: procedural.root,
      source: 'procedural',
      triangleCount: countTriangles(procedural.root),
      updateAnimation: procedural.updateAnimation,
    };
  }

  let dracoLoader: DRACOLoader | null = null;
  try {
    let buffer: ArrayBuffer;
    if (customGlbBuffer) {
      buffer = customGlbBuffer.slice(0);
      onProgress?.(55);
    } else {
      const response = await fetch(definition.modelUrl!, { signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      buffer = await response.arrayBuffer();
      onProgress?.(60);
    }

    const gltfLoader = new GLTFLoader();
    dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(resolveLocalDracoPath());
    gltfLoader.setDRACOLoader(dracoLoader);
    if (MeshoptDecoder) {
      gltfLoader.setMeshoptDecoder(MeshoptDecoder);
    }

    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Chargement annulé', 'AbortError'));
        return;
      }
      gltfLoader.parse(buffer, '', resolve, reject);
    });

    const triangleCount = countTriangles(gltf.scene);
    let sceneRoot: THREE.Group = gltf.scene;
    if (normalizeLoadedRoot) {
      sceneRoot = normalizeAndCenterGlbScene(gltf.scene);
      collectNormalizedGlbPartNodes(sceneRoot);
    }

    onProgress?.(100);
    return {
      root: sceneRoot,
      source: 'gltf',
      triangleCount,
    };
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    const procedural = buildProcedural();
    onProgress?.(100);
    return {
      root: procedural.root,
      source: 'procedural',
      fallbackReason:
        err instanceof Error
          ? `Modèle glTF indisponible (${err.message}) — repli procédural activé.`
          : 'Modèle glTF indisponible — repli procédural activé.',
      triangleCount: countTriangles(procedural.root),
      updateAnimation: procedural.updateAnimation,
    };
  } finally {
    dracoLoader?.dispose();
  }
}
