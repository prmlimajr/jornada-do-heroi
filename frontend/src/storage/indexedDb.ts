import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  MAX_SNAPSHOTS,
  createBackup,
  loadRunRecord,
  loadProfile,
  mergeProfiles,
  type Backup,
  type Profile,
  type RunRecord,
  type RunSummary,
} from '@jornada/engine';
import type { GameStorage, ImportResult, LoadedRun, RunListing } from './types';

interface Snapshot {
  /** "<runId>#<turno com zeros à esquerda>": ordena por turno dentro da jornada. */
  key: string;
  runId: string;
  savedAt: string;
  record: RunRecord;
}

interface JornadaDB extends DBSchema {
  profile: { key: string; value: Profile };
  runs: { key: string; value: RunRecord };
  history: { key: string; value: RunSummary };
  snapshots: { key: string; value: Snapshot; indexes: { runId: string } };
}

export const DB_NAME = 'jornada-do-heroi';
const DB_VERSION = 1;
const PROFILE_KEY = 'main';

const snapshotKey = (record: RunRecord) =>
  `${record.id}#${String(record.state.turn).padStart(8, '0')}`;

export function openJornadaDB(name = DB_NAME): Promise<IDBPDatabase<JornadaDB>> {
  return openDB<JornadaDB>(name, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore('profile');
      db.createObjectStore('runs', { keyPath: 'id' });
      db.createObjectStore('history', { keyPath: 'id' });
      const snapshots = db.createObjectStore('snapshots', { keyPath: 'key' });
      snapshots.createIndex('runId', 'runId');
    },
  });
}

export function createIndexedDbStorage(name = DB_NAME): GameStorage {
  const dbPromise = openJornadaDB(name);

  async function snapshotsOf(runId: string): Promise<Snapshot[]> {
    const db = await dbPromise;
    const list = await db.getAllFromIndex('snapshots', 'runId', runId);
    return list.sort((a, b) => a.key.localeCompare(b.key));
  }

  return {
    async listRuns() {
      const db = await dbPromise;
      const tx = db.transaction(['runs', 'snapshots']);
      const [keys, snapshotRunIds] = await Promise.all([
        tx.objectStore('runs').getAllKeys(),
        tx.objectStore('snapshots').index('runId').getAllKeys(),
      ]);
      const withSnapshots = new Set<string>();
      for (const key of snapshotRunIds) withSnapshots.add(key.split('#')[0]!);
      const listings: RunListing[] = [];
      for (const id of keys) {
        const raw = await db.get('runs', id);
        try {
          listings.push({
            id,
            record: loadRunRecord(raw),
            error: null,
            hasSnapshots: withSnapshots.has(id),
          });
        } catch (error) {
          listings.push({
            id,
            record: null,
            error: (error as Error).message,
            hasSnapshots: withSnapshots.has(id),
          });
        }
      }
      return listings.sort((a, b) =>
        (b.record?.updatedAt ?? '').localeCompare(a.record?.updatedAt ?? ''),
      );
    },

    async loadRun(id): Promise<LoadedRun> {
      const db = await dbPromise;
      let mainError: Error;
      try {
        return { record: loadRunRecord(await db.get('runs', id)), restoredFromSnapshot: false };
      } catch (error) {
        mainError = error as Error;
      }
      for (const snap of (await snapshotsOf(id)).reverse()) {
        try {
          const record = loadRunRecord(snap.record);
          await db.put('runs', record);
          return { record, restoredFromSnapshot: true };
        } catch {
          // tenta o anterior
        }
      }
      throw mainError;
    },

    async saveRun(record, options = {}) {
      const db = await dbPromise;
      const tx = db.transaction(['runs', 'snapshots'], 'readwrite');
      await tx.objectStore('runs').put(record);
      if (options.snapshot) {
        const store = tx.objectStore('snapshots');
        await store.put({
          key: snapshotKey(record),
          runId: record.id,
          savedAt: record.updatedAt,
          record,
        });
        const keys = (await store.index('runId').getAllKeys(record.id)).sort();
        for (const old of keys.slice(0, Math.max(0, keys.length - MAX_SNAPSHOTS))) {
          await store.delete(old);
        }
      }
      await tx.done;
    },

    async deleteRun(id) {
      const db = await dbPromise;
      const tx = db.transaction(['runs', 'snapshots'], 'readwrite');
      await tx.objectStore('runs').delete(id);
      const snapshots = tx.objectStore('snapshots');
      for (const key of await snapshots.index('runId').getAllKeys(id)) await snapshots.delete(key);
      await tx.done;
    },

    async archiveRun(summary) {
      const db = await dbPromise;
      const tx = db.transaction(['runs', 'snapshots', 'history'], 'readwrite');
      await tx.objectStore('history').put(summary);
      await tx.objectStore('runs').delete(summary.id);
      const snapshots = tx.objectStore('snapshots');
      for (const key of await snapshots.index('runId').getAllKeys(summary.id)) {
        await snapshots.delete(key);
      }
      await tx.done;
    },

    async listHistory() {
      const db = await dbPromise;
      const all = await db.getAll('history');
      return all.sort((a, b) => b.endedAt.localeCompare(a.endedAt));
    },

    async getProfile() {
      const db = await dbPromise;
      return loadProfile((await db.get('profile', PROFILE_KEY)) ?? null);
    },

    async saveProfile(profile) {
      const db = await dbPromise;
      await db.put('profile', profile, PROFILE_KEY);
    },

    async exportAll(now): Promise<Backup> {
      const db = await dbPromise;
      const tx = db.transaction(['profile', 'runs', 'history']);
      const [profile, runs, history] = await Promise.all([
        tx.objectStore('profile').get(PROFILE_KEY),
        tx.objectStore('runs').getAll(),
        tx.objectStore('history').getAll(),
      ]);
      return createBackup(profile ?? null, runs, history, now);
    },

    async importAll(backup): Promise<ImportResult> {
      const db = await dbPromise;
      const tx = db.transaction(['profile', 'runs', 'history'], 'readwrite');
      const runs = tx.objectStore('runs');
      let runCount = 0;
      for (const record of backup.runs) {
        const existing = await runs.get(record.id);
        if (existing && existing.updatedAt > record.updatedAt) continue;
        await runs.put(record);
        runCount++;
      }
      const history = tx.objectStore('history');
      for (const summary of backup.history) await history.put(summary);
      const profiles = tx.objectStore('profile');
      const merged = mergeProfiles(
        loadProfile((await profiles.get(PROFILE_KEY)) ?? null),
        backup.profile,
      );
      if (merged) await profiles.put(merged, PROFILE_KEY);
      await tx.done;
      return { runs: runCount, history: backup.history.length };
    },

    async requestPersistence() {
      const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
      if (!storage?.persist) return null;
      if (await storage.persisted()) return true;
      return storage.persist();
    },
  };
}
