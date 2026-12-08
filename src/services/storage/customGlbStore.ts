import {
  MachineDefinition,
  MachineFamily,
  MachinePart,
  MachinePartGroup,
} from '../../physics/types';

export type AutoExplodeStrategy = 'auto' | 'radial' | 'axial_z' | 'axial_y';

export interface CustomGlbModelRecord {
  id: string;
  name: string;
  fileName: string;
  family: MachineFamily;
  description: string;
  byteLength: number;
  triangleCount: number;
  meshCount: number;
  explodeStrategy: AutoExplodeStrategy;
  warnings: string[];
  createdAt: string;
  updatedAt: string;
  definition: MachineDefinition;
}

export const RECOMMENDED_CUSTOM_GLB_BYTES = 5 * 1024 * 1024; // Annexe B target (5 Mo)
export const MAX_CUSTOM_GLB_BYTES = 15 * 1024 * 1024; // Hard safety cap (15 Mo)
export const RECOMMENDED_CUSTOM_GLB_TRIANGLES = 150_000; // Annexe B budget
export const MAX_CUSTOM_GLB_TRIANGLES = 250_000; // Mobile WebGL safety cap

const DB_NAME = 'fluidlab_custom_models_db';
const DB_VERSION = 1;
const STORE_META = 'custom_models_meta';
const STORE_FILES = 'custom_models_files';
const SYNC_EVENT = 'fluidlab:custom-models-updated';

let dbPromise: Promise<IDBDatabase> | null = null;
const memoryFallbackFiles = new Map<string, ArrayBuffer>();
const memoryFallbackMeta = new Map<string, CustomGlbModelRecord>();

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function notifyCustomModelsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  }
}

export function subscribeCustomGlbUpdates(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(SYNC_EVENT, listener);
  return () => window.removeEventListener(SYNC_EVENT, listener);
}

function getCustomModelsDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Impossible d’ouvrir IndexedDB pour les modèles 3D.'));
    };
  });
  return dbPromise;
}

export interface GlbBinaryValidationResult {
  valid: boolean;
  error?: string;
  warnings: string[];
  byteLength: number;
}

/**
 * Validates binary glTF (.glb) header magic bytes (`glTF`), version 2, and byte limits
 * before attempting Three.js parsing or persisting in IndexedDB.
 */
export function validateGlbBinaryBuffer(buffer: ArrayBuffer): GlbBinaryValidationResult {
  const byteLength = buffer.byteLength;
  const warnings: string[] = [];

  if (byteLength < 12) {
    return {
      valid: false,
      error: 'Fichier trop petit pour être un assemblage glTF binaire (.glb) valide.',
      warnings,
      byteLength,
    };
  }
  if (byteLength > MAX_CUSTOM_GLB_BYTES) {
    return {
      valid: false,
      error: `Le fichier (${(byteLength / (1024 * 1024)).toFixed(2)} Mo) dépasse le plafond autorisé de 15 Mo.`,
      warnings,
      byteLength,
    };
  }

  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);

  if (magic !== 0x46546c67 || version !== 2) {
    return {
      valid: false,
      error: 'En-tête glTF binaire (.glb v2) invalide. Exportez en .glb depuis SolidWorks, Fusion ou Blender.',
      warnings,
      byteLength,
    };
  }
  if (declaredLength > byteLength || declaredLength < 12) {
    return {
      valid: false,
      error: 'Longueur binaire glTF corrompue ou fichier tronqué.',
      warnings,
      byteLength,
    };
  }

  if (byteLength > RECOMMENDED_CUSTOM_GLB_BYTES) {
    warnings.push(
      `Taille (${(byteLength / (1024 * 1024)).toFixed(2)} Mo) supérieure à la cible Annexe B de 5 Mo (pensez à compresser via gltf-transform).`
    );
  }

  return { valid: true, warnings, byteLength };
}

export async function listCustomGlbModels(): Promise<CustomGlbModelRecord[]> {
  if (!hasIndexedDb()) {
    return Array.from(memoryFallbackMeta.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }
  try {
    const db = await getCustomModelsDb();
    const list = await new Promise<CustomGlbModelRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const store = tx.objectStore(STORE_META);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CustomGlbModelRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function saveCustomGlbModel(
  record: CustomGlbModelRecord,
  buffer: ArrayBuffer
): Promise<void> {
  if (!hasIndexedDb()) {
    memoryFallbackMeta.set(record.id, record);
    memoryFallbackFiles.set(record.id, buffer.slice(0));
    notifyCustomModelsUpdated();
    return;
  }
  const db = await getCustomModelsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_FILES], 'readwrite');
    tx.objectStore(STORE_META).put(record);
    tx.objectStore(STORE_FILES).put(buffer, record.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Échec de sauvegarde IndexedDB.'));
  });
  notifyCustomModelsUpdated();
}

export async function updateCustomGlbMetadata(record: CustomGlbModelRecord): Promise<void> {
  const updated: CustomGlbModelRecord = {
    ...record,
    updatedAt: new Date().toISOString(),
  };
  if (!hasIndexedDb()) {
    memoryFallbackMeta.set(updated.id, updated);
    notifyCustomModelsUpdated();
    return;
  }
  const db = await getCustomModelsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put(updated);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Échec de mise à jour des métadonnées.'));
  });
  notifyCustomModelsUpdated();
}

export async function getCustomGlbBuffer(id: string): Promise<ArrayBuffer | null> {
  if (!hasIndexedDb()) {
    return memoryFallbackFiles.get(id) ?? null;
  }
  try {
    const db = await getCustomModelsDb();
    return await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(STORE_FILES, 'readonly');
      const req = tx.objectStore(STORE_FILES).get(id);
      req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomGlbModel(id: string): Promise<void> {
  if (!hasIndexedDb()) {
    memoryFallbackMeta.delete(id);
    memoryFallbackFiles.delete(id);
    notifyCustomModelsUpdated();
    return;
  }
  const db = await getCustomModelsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_FILES], 'readwrite');
    tx.objectStore(STORE_META).delete(id);
    tx.objectStore(STORE_FILES).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  notifyCustomModelsUpdated();
}

export interface CustomMachineConfigExport {
  schemaVersion: 'fluidlab_machine_config_v1';
  exportedAt: string;
  name: string;
  family: MachineFamily;
  explodeStrategy: AutoExplodeStrategy;
  parts: MachinePart[];
  hotspots: Array<{ partId: string; textFr: string }>;
}

const VALID_GROUPS = new Set<MachinePartGroup>([
  'rotor',
  'stator',
  'seal',
  'bearing',
  'casing',
  'fastener',
  'auxiliary',
]);

export function exportCustomMachineConfigJson(record: CustomGlbModelRecord): string {
  const payload: CustomMachineConfigExport = {
    schemaVersion: 'fluidlab_machine_config_v1',
    exportedAt: new Date().toISOString(),
    name: record.name,
    family: record.family,
    explodeStrategy: record.explodeStrategy,
    parts: record.definition.parts,
    hotspots: record.definition.hotspots,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseCustomMachineConfigJson(rawText: string): {
  name?: string;
  family?: MachineFamily;
  explodeStrategy?: AutoExplodeStrategy;
  parts: MachinePart[];
  hotspots?: Array<{ partId: string; textFr: string }>;
} | null {
  try {
    if (!rawText || rawText.length > 1_500_000) return null;
    const parsed = JSON.parse(rawText, (key, value) =>
      key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value
    ) as Record<string, unknown>;

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (!Array.isArray(parsed.parts) || parsed.parts.length === 0) return null;

    const cleanParts: MachinePart[] = [];
    for (let i = 0; i < parsed.parts.length; i++) {
      const p = parsed.parts[i];
      if (!p || typeof p !== 'object' || Array.isArray(p)) continue;
      const rec = p as Record<string, unknown>;
      if (typeof rec.id !== 'string' || typeof rec.labelFr !== 'string') continue;

      const rawVec = Array.isArray(rec.explodeVector) ? rec.explodeVector : [0, 1, 0];
      const vx = Number.isFinite(Number(rawVec[0])) ? Number(rawVec[0]) : 0;
      const vy = Number.isFinite(Number(rawVec[1])) ? Number(rawVec[1]) : 0;
      const vz = Number.isFinite(Number(rawVec[2])) ? Number(rawVec[2]) : 0;

      const group: MachinePartGroup =
        typeof rec.group === 'string' && VALID_GROUPS.has(rec.group as MachinePartGroup)
          ? (rec.group as MachinePartGroup)
          : 'auxiliary';

      cleanParts.push({
        id: rec.id.slice(0, 64),
        labelFr: rec.labelFr.slice(0, 120),
        role: typeof rec.role === 'string' ? rec.role.slice(0, 400) : 'Organe mécanique importé.',
        group,
        meshName: typeof rec.meshName === 'string' ? rec.meshName.slice(0, 90) : rec.id,
        explodeVector: [vx, vy, vz],
        explodeDistance: Math.max(
          0,
          Math.min(10, Number.isFinite(Number(rec.explodeDistance)) ? Number(rec.explodeDistance) : 0.75)
        ),
        explodeOrder: Math.max(
          1,
          Math.round(Number.isFinite(Number(rec.explodeOrder)) ? Number(rec.explodeOrder) : i + 1)
        ),
        material: typeof rec.material === 'string' ? rec.material.slice(0, 90) : undefined,
        physicsLinks: Array.isArray(rec.physicsLinks)
          ? rec.physicsLinks.filter((x): x is string => typeof x === 'string').slice(0, 6)
          : undefined,
      });
    }

    if (cleanParts.length === 0) return null;

    const family: MachineFamily | undefined =
      parsed.family === 'pump' || parsed.family === 'turbine' || parsed.family === 'compressor'
        ? parsed.family
        : undefined;
    const explodeStrategy: AutoExplodeStrategy | undefined =
      parsed.explodeStrategy === 'auto' ||
      parsed.explodeStrategy === 'radial' ||
      parsed.explodeStrategy === 'axial_z' ||
      parsed.explodeStrategy === 'axial_y'
        ? parsed.explodeStrategy
        : undefined;

    const hotspots = Array.isArray(parsed.hotspots)
      ? parsed.hotspots
          .filter(
            (h): h is { partId: string; textFr: string } =>
              Boolean(h) &&
              typeof h === 'object' &&
              typeof (h as { partId?: unknown }).partId === 'string' &&
              typeof (h as { textFr?: unknown }).textFr === 'string'
          )
          .slice(0, 16)
      : undefined;

    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 100) : undefined,
      family,
      explodeStrategy,
      parts: cleanParts,
      hotspots,
    };
  } catch {
    return null;
  }
}
