/** Capa mínima sobre IndexedDB. */
export type StoreName = 'garments' | 'outfits' | 'sessions' | 'collections' | 'inspirations' | 'kv' | 'originals' | 'displays' | 'thumbs';
export const META: StoreName[] = ['garments', 'outfits', 'sessions', 'collections', 'inspirations', 'kv'];
export const IMAGES: StoreName[] = ['originals', 'displays', 'thumbs'];

/** Cada posición lleva la base de la versión i a la i+1. Solo se agregan pasos: nunca se borra ni reescribe uno publicado. */
export type Migration = (db: IDBDatabase, tx: IDBTransaction) => void;
export const MIGRATIONS: Migration[] = [
  db => {
    for (const s of ['garments', 'outfits', 'sessions', 'collections', 'inspirations'] as const) db.createObjectStore(s, { keyPath: 'id' });
    db.createObjectStore('kv');
    for (const s of IMAGES) db.createObjectStore(s);
  },
];

export class StorageError extends Error { constructor(m: string, readonly full = false) { super(m); } }
export function explain(e: unknown): StorageError {
  if (e instanceof StorageError) return e;
  const n = (e as DOMException)?.name;
  if (n === 'QuotaExceededError') return new StorageError('No hay espacio suficiente en el iPhone. Libera espacio y vuelve a intentarlo; lo anterior sigue guardado.', true);
  if (n === 'VersionError') return new StorageError('Hay una versión más nueva de VESTRA en uso. Cierra la app y ábrela otra vez.');
  return new StorageError(`No se pudo guardar (${(e as Error)?.message || n || 'error desconocido'}). Lo anterior sigue intacto.`);
}

export class DB {
  private constructor(readonly raw: IDBDatabase) {}
  static open(name = 'vestra', migrations = MIGRATIONS): Promise<DB> {
    return new Promise((ok, no) => {
      const r = indexedDB.open(name, migrations.length);
      r.onupgradeneeded = ev => { for (let v = ev.oldVersion; v < migrations.length; v++) migrations[v](r.result, r.transaction!); };
      r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(new DB(r.result)); };
      r.onerror = () => no(explain(r.error)); r.onblocked = () => no(new StorageError('VESTRA está abierta en otra ventana. Ciérrala para terminar de actualizar.'));
    });
  }
  /** Ejecuta escrituras en una sola transacción: se aplican todas o ninguna. */
  write(stores: StoreName[], f: (s: (n: StoreName) => IDBObjectStore) => void): Promise<void> {
    return new Promise((ok, no) => {
      let tx: IDBTransaction;
      try { tx = this.raw.transaction(stores, 'readwrite'); } catch (e) { return no(explain(e)); }
      tx.oncomplete = () => ok(); tx.onabort = () => no(explain(tx.error)); tx.onerror = () => { /* onabort informa */ };
      try { f(n => tx.objectStore(n)); } catch (e) { try { tx.abort(); } catch { /* ya terminada */ } no(explain(e)); }
    });
  }
  private read<T>(s: StoreName, f: (o: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((ok, no) => { try { const r = f(this.raw.transaction(s).objectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => no(explain(r.error)); } catch (e) { no(explain(e)); } });
  }
  all<T>(s: StoreName) { return this.read<T[]>(s, o => o.getAll()); }
  keys(s: StoreName) { return this.read(s, o => o.getAllKeys()) as Promise<string[]>; }
  get<T>(s: StoreName, k: string) { return this.read<T | undefined>(s, o => o.get(k)); }
  close() { this.raw.close(); }
}
