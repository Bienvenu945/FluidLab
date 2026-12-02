import { FluidLabState, loadWorkspaceState, sanitizeAndHydrateState } from './localStore';

const DB_NAME = 'fluidlab_indexed_db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const WORKSPACE_KEY = 'active_state_v2';

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openFluidLabDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open error'));
  });
}

export async function loadWorkspaceFromIndexedDb(): Promise<FluidLabState> {
  const localFallback = loadWorkspaceState();
  if (!hasIndexedDb()) {
    return localFallback;
  }

  try {
    const db = await openFluidLabDb();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(WORKSPACE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (raw && typeof raw === 'object') {
      const hydrated = sanitizeAndHydrateState(raw);
      if (hydrated) return hydrated;
    }

    // First run with IndexedDB: seed from existing localStorage workspace seamlessly
    await saveWorkspaceToIndexedDb(localFallback);
    return localFallback;
  } catch {
    return localFallback;
  }
}

export async function saveWorkspaceToIndexedDb(state: FluidLabState): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openFluidLabDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Graceful fallback handled by localStorage mirror
  }
}

export async function clearIndexedDbWorkspace(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openFluidLabDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function getLocalStorageStats(): Promise<{
  backend: 'IndexedDB + localStorage' | 'localStorage uniquement';
  usedBytes: number | null;
  quotaBytes: number | null;
}> {
  const idbReady = hasIndexedDb();
  let usedBytes: number | null = null;
  let quotaBytes: number | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usedBytes = typeof est.usage === 'number' ? est.usage : null;
      quotaBytes = typeof est.quota === 'number' ? est.quota : null;
    } catch {
      // Ignore browser estimate errors
    }
  }

  return {
    backend: idbReady ? 'IndexedDB + localStorage' : 'localStorage uniquement',
    usedBytes,
    quotaBytes,
  };
}
