import {
  FluidLabState,
  loadWorkspaceDetailed,
  sanitizeAndHydrateState,
  WorkspaceLoadResult,
} from './localStore';

const DB_NAME = 'fluidlab_indexed_db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const WORKSPACE_KEY = 'active_state_v2';

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function getFluidLabDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      db.onclose = () => {
        cachedDbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error || new Error('IndexedDB open error'));
    };
  });
  return cachedDbPromise;
}

export async function loadWorkspaceFromIndexedDb(): Promise<WorkspaceLoadResult> {
  const localResult = loadWorkspaceDetailed();
  if (localResult.status === 'corrupted') {
    return localResult;
  }
  if (!hasIndexedDb()) {
    return localResult;
  }

  try {
    const db = await getFluidLabDb();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(WORKSPACE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (raw && typeof raw === 'object') {
      const hydrated = sanitizeAndHydrateState(raw);
      if (hydrated) return { status: 'ok', state: hydrated };
    }

    if (localResult.status === 'ok') {
      await saveWorkspaceToIndexedDb(localResult.state);
    }
    return localResult;
  } catch {
    cachedDbPromise = null;
    return localResult;
  }
}

export async function saveWorkspaceToIndexedDb(
  state: FluidLabState
): Promise<{ ok: boolean; error?: string }> {
  if (!hasIndexedDb()) {
    return { ok: true };
  }
  try {
    const db = await getFluidLabDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({ ...state, schemaVersion: 2 }, WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || tx.error);
    });
    return { ok: true };
  } catch (err) {
    cachedDbPromise = null;
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Échec d’écriture IndexedDB (${err.message}).`
          : 'Échec d’écriture IndexedDB.',
    };
  }
}

export async function clearIndexedDbWorkspace(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await getFluidLabDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    cachedDbPromise = null;
  }
}

export async function requestPersistentStorage(): Promise<boolean | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return null;
  try {
    if (navigator.storage.persisted) {
      const already = await navigator.storage.persisted();
      if (already) return true;
    }
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

export async function getLocalStorageStats(): Promise<{
  backend: 'IndexedDB + localStorage' | 'localStorage uniquement';
  usedBytes: number | null;
  quotaBytes: number | null;
  persisted: boolean | null;
}> {
  const idbReady = hasIndexedDb();
  let usedBytes: number | null = null;
  let quotaBytes: number | null = null;
  let persisted: boolean | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    if (navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        usedBytes = typeof est.usage === 'number' ? est.usage : null;
        quotaBytes = typeof est.quota === 'number' ? est.quota : null;
      } catch {
        // Ignore browser estimate errors
      }
    }
    if (navigator.storage.persisted) {
      try {
        persisted = await navigator.storage.persisted();
      } catch {
        // Ignore
      }
    }
  }

  return {
    backend: idbReady ? 'IndexedDB + localStorage' : 'localStorage uniquement',
    usedBytes,
    quotaBytes,
    persisted,
  };
}
