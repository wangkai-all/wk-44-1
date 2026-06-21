import { openDB, IDBPDatabase } from 'idb';
import type { Scheme } from '../core/types';
import { DB_NAME, VERSION, STORES } from './schema';

interface ThumbnailRecord {
  schemeId: string;
  thumbnail: string;
  updatedAt: number;
}

interface AutosaveRecord {
  key: string;
  schemeId: string;
  schemeSnapshot: Scheme;
  updatedAt: number;
}

async function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORES.schemes)) {
        db.createObjectStore(STORES.schemes, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.thumbnails)) {
        db.createObjectStore(STORES.thumbnails, { keyPath: 'schemeId' });
      }
      if (!db.objectStoreNames.contains(STORES.autosave)) {
        db.createObjectStore(STORES.autosave, { keyPath: 'key' });
      }
    },
  });
}

export async function saveScheme(scheme: Scheme, thumbnail?: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction([STORES.schemes, STORES.thumbnails], 'readwrite');

  const schemeToStore = thumbnail ? { ...scheme, thumbnail: undefined } : scheme;
  await tx.objectStore(STORES.schemes).put(schemeToStore);

  if (thumbnail) {
    const thumbRecord: ThumbnailRecord = {
      schemeId: scheme.id,
      thumbnail,
      updatedAt: Date.now(),
    };
    await tx.objectStore(STORES.thumbnails).put(thumbRecord);
  }

  await tx.done;
}

export async function loadScheme(id: string): Promise<Scheme | null> {
  const db = await getDB();
  const scheme = await db.get(STORES.schemes, id);
  if (!scheme) return null;

  try {
    const thumb = await db.get(STORES.thumbnails, id);
    if (thumb && thumb.thumbnail) {
      scheme.thumbnail = thumb.thumbnail;
    }
  } catch {
  }

  return scheme as Scheme;
}

export async function loadAllSchemes(): Promise<
  Array<Pick<Scheme, 'id' | 'name' | 'note' | 'thumbnail' | 'createdAt' | 'updatedAt'>>
> {
  const db = await getDB();
  const all = await db.getAll(STORES.schemes);
  const schemes = (all as Scheme[]).map((s) => ({
    id: s.id,
    name: s.name,
    note: s.note,
    thumbnail: s.thumbnail,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  }));

  for (const s of schemes) {
    try {
      const thumb = await db.get(STORES.thumbnails, s.id);
      if (thumb && thumb.thumbnail) {
        s.thumbnail = thumb.thumbnail;
      }
    } catch {
    }
  }

  schemes.sort((a, b) => b.updatedAt - a.updatedAt);
  return schemes;
}

export async function deleteScheme(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction([STORES.schemes, STORES.thumbnails, STORES.autosave], 'readwrite');
  await tx.objectStore(STORES.schemes).delete(id);
  await tx.objectStore(STORES.thumbnails).delete(id);
  const autosaveKey = `draft_${id}`;
  await tx.objectStore(STORES.autosave).delete(autosaveKey);
  await tx.done;
}

export async function saveAutosave(schemeId: string, schemeSnapshot: Scheme): Promise<void> {
  const db = await getDB();
  const record: AutosaveRecord = {
    key: `draft_${schemeId}`,
    schemeId,
    schemeSnapshot,
    updatedAt: Date.now(),
  };
  await db.put(STORES.autosave, record);
}

export async function loadAutosave(schemeId: string): Promise<Scheme | null> {
  const db = await getDB();
  const key = `draft_${schemeId}`;
  const record = (await db.get(STORES.autosave, key)) as AutosaveRecord | undefined;
  return record ? record.schemeSnapshot : null;
}
