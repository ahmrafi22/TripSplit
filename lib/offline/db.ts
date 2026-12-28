// A small IndexedDB wrapper. The service worker (public/sw.js) opens the same
// database, so the name, version and stores must match.

const NAME = 'tripsplit';
const VERSION = 1;

/** 'data': the account, trip list and saved trips. 'changes': changes waiting to be sent. */
type StoreName = 'data' | 'changes';

// Used when the browser blocks storage: the app still works, but only until it is closed
const memory: Record<StoreName, Map<string, unknown>> = { data: new Map(), changes: new Map() };

let opening: Promise<IDBDatabase | null> | undefined;

function open(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(NAME, VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      request.result.createObjectStore('data');
      request.result.createObjectStore('changes');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      // iPhones close it when the app has been in the background for a while
      db.onclose = () => { opening = undefined; };
      resolve(db);
    };
    request.onerror = () => resolve(null);
  });
  return opening;
}

async function run<T>(
  name: StoreName,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T> | void,
  fallback: (store: Map<string, unknown>) => T
): Promise<T> {
  let db = await open();
  if (!db) return fallback(memory[name]);

  const options: IDBTransactionOptions = { durability: name === 'changes' ? 'strict' : 'default' };
  let tx: IDBTransaction;
  try {
    tx = db.transaction(name, mode, options);
  } catch {
    // The connection was closed under us; open a new one
    opening = undefined;
    db = await open();
    if (!db) return fallback(memory[name]);
    tx = db.transaction(name, mode, options);
  }

  return new Promise<T>((resolve, reject) => {
    const request = action(tx.objectStore(name));
    tx.oncomplete = () => resolve(request?.result as T);
    tx.onabort = () => reject(tx.error);
  });
}

export function read<T>(name: StoreName, key: string): Promise<T | undefined> {
  return run<T | undefined>(name, 'readonly', (s) => s.get(key), (m) => m.get(key) as T | undefined);
}

export function readAll<T>(name: StoreName): Promise<T[]> {
  return run<T[]>(name, 'readonly', (s) => s.getAll(), (m) => [...m.values()] as T[]);
}

export function readKeys(name: StoreName): Promise<string[]> {
  return run<string[]>(name, 'readonly', (s) => s.getAllKeys() as IDBRequest<string[]>, (m) => [...m.keys()]);
}

export function clear(name: StoreName): Promise<void> {
  return run<void>(name, 'readwrite', (s) => s.clear() as IDBRequest<void>, (m) => m.clear());
}

/**
 * Replaces a value based on the current one; returning undefined deletes it. Nothing
 * can change it in between, not even another tab or the service worker.
 */
export function update<T>(
  name: StoreName,
  key: string,
  change: (current: T | undefined) => T | undefined
): Promise<void> {
  return run<void>(
    name,
    'readwrite',
    (store) => {
      const current = store.get(key);
      current.onsuccess = () => {
        const next = change(current.result);
        if (next === undefined) store.delete(key);
        else store.put(next, key);
      };
    },
    (map) => {
      const next = change(map.get(key) as T | undefined);
      if (next === undefined) map.delete(key);
      else map.set(key, next);
    }
  );
}

export const write = <T>(name: StoreName, key: string, value: T) =>
  update<T>(name, key, () => value);

export const remove = (name: StoreName, key: string) => update(name, key, () => undefined);
