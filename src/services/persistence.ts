import type {PlayerSave} from '../types/game';
import {createDefaultSave, mergeSaveWithDefaults} from './progressionService';

const DB_NAME = 'sweet-chomp-db';
const DB_VERSION = 1;
const STORE_NAME = 'player_state';
const RECORD_KEY = 'primary_save';
const LOCAL_STORAGE_KEY = 'sweet_chomp_evolution_save_v1';

function hasIndexedDB(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorage(): PlayerSave | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    return mergeSaveWithDefaults(parsed);
  } catch {
    return null;
  }
}

function writeLocalStorage(save: PlayerSave): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota / private mode failures silently
  }
}

export async function loadPlayerSave(): Promise<PlayerSave> {
  const localBackup = readLocalStorage();

  if (hasIndexedDB()) {
    try {
      const db = await openDatabase();
      const record = await new Promise<Partial<PlayerSave> | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(RECORD_KEY);
        req.onsuccess = () => resolve(req.result as Partial<PlayerSave> | undefined);
        req.onerror = () => reject(req.error);
      });
      db.close();

      if (record) {
        const merged = mergeSaveWithDefaults(record);
        writeLocalStorage(merged);
        return merged;
      }
    } catch {
      // Fallback seamlessly to localStorage backup below
    }
  }

  if (localBackup) {
    return localBackup;
  }

  const fresh = createDefaultSave();
  await persistPlayerSave(fresh);
  return fresh;
}

export async function persistPlayerSave(save: PlayerSave): Promise<void> {
  writeLocalStorage(save);

  if (hasIndexedDB()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(save, RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      db.close();
    } catch {
      // localStorage mirror already holds latest state
    }
  }
}

export async function clearPlayerSave(): Promise<PlayerSave> {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  } catch {
    // ignore
  }

  if (hasIndexedDB()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      db.close();
    } catch {
      // ignore
    }
  }

  const fresh = createDefaultSave();
  await persistPlayerSave(fresh);
  return fresh;
}
