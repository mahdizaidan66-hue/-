import { SurahContent } from '../data/quranData';

const DB_NAME = 'NoorAlWilayaQuranDB';
const STORE_NAME = 'surahs';
const DB_VERSION = 1;

function openQuranDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSurahToOfflineDB(surah: SurahContent): Promise<void> {
  const db = await openQuranDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(surah, surah.number);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSurahFromOfflineDB(surahNumber: number): Promise<SurahContent | null> {
  try {
    const db = await openQuranDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(surahNumber);
      req.onsuccess = () => resolve((req.result as SurahContent) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function countOfflineSurahs(): Promise<number> {
  try {
    const db = await openQuranDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

/**
 * Ensures the complete 114-Surah Uthmani Quran bundled inside the app is also
 * mirrored into IndexedDB so zero external requests are ever needed.
 */
export async function downloadFullQuranOffline(
  onProgress?: (percent: number) => void
): Promise<number> {
  onProgress?.(20);
  const res = await fetch('/data/quran-uthmani.json');
  if (!res.ok) {
    throw new Error('ملف المصحف المحلي غير متاح حالياً.');
  }
  onProgress?.(55);
  const surahs = (await res.json()) as Array<{
    n: number;
    name: string;
    b: 0 | 1;
    v: string[];
  }>;
  if (!Array.isArray(surahs) || surahs.length < 114) {
    throw new Error('بيانات المصحف غير مكتملة.');
  }

  onProgress?.(80);
  const db = await openQuranDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const s of surahs) {
      const content: SurahContent = {
        number: s.n,
        name: s.name,
        bismillah: s.b === 1,
        verses: s.v.map((text, idx) => ({ number: idx + 1, text })),
      };
      store.put(content, s.n);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  onProgress?.(100);
  return surahs.length;
}

