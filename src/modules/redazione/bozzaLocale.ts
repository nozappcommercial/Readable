"use client";

/** Copia locale della bozza in IndexedDB, per quando il salvataggio fallisce (offline). */
const DB = "readable";
const STORE = "bozze";

function apri(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}

async function op<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await apri();
  return new Promise((ok, ko) => {
    const req = fn(db.transaction(STORE, modo).objectStore(STORE));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });
}

export const salvaLocale = (chiave: string, dati: unknown) => op("readwrite", (s) => s.put({ dati, quando: Date.now() }, chiave)).catch(() => {});
export const leggiLocale = <T,>(chiave: string) => op<{ dati: T; quando: number } | undefined>("readonly", (s) => s.get(chiave)).catch(() => undefined);
export const cancellaLocale = (chiave: string) => op("readwrite", (s) => s.delete(chiave)).catch(() => {});
