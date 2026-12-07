import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  createBackup,
  getClass,
  makeRunRecord,
  newGame,
  newProfile,
  startingGear,
  step,
  summarizeRun,
  type Character,
  type RunRecord,
} from '@jornada/engine';
import { createIndexedDbStorage, openJornadaDB } from './indexedDb';

const hero: Character = {
  name: 'Brunhilda',
  raceId: 'anao',
  classId: 'guerreiro',
  level: 1,
  baseAttributes: { for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 },
  raceAttributeChoices: [],
  trainedSkills: ['luta', 'fortitude', 'atletismo', 'percepcao'],
  powers: [],
  hp: 31,
  mp: 3,
  ...startingGear(getClass('guerreiro')!),
};

let dbCounter = 0;
const freshStorage = () => {
  const name = `teste-${++dbCounter}`;
  return { storage: createIndexedDbStorage(name), name };
};

function record(id: string, turnSteps = 0, updatedAt = '2026-12-06T10:00:00.000Z'): RunRecord {
  let { state } = newGame(hero, id);
  for (let i = 0; i < turnSteps; i++) {
    state = step(state, { type: 'choose', choiceId: 'entrar' }).state;
    state = step(state, { type: 'choose', choiceId: 'sair' }).state;
  }
  return makeRunRecord(id, state, [{ kind: 'narration', text: `log ${id}` }], updatedAt, updatedAt);
}

describe('armazenamento IndexedDB', () => {
  it('salva, lista e carrega jornadas (duas ao mesmo tempo)', async () => {
    const { storage } = freshStorage();
    await storage.saveRun(record('a', 0, '2026-12-06T10:00:00.000Z'));
    await storage.saveRun(record('b', 0, '2026-12-06T11:00:00.000Z'));
    const list = await storage.listRuns();
    expect(list.map((r) => r.id)).toEqual(['b', 'a']);
    const loaded = await storage.loadRun('a');
    expect(loaded.restoredFromSnapshot).toBe(false);
    expect(loaded.record).toEqual(record('a', 0, '2026-12-06T10:00:00.000Z'));
  });

  it('mantém só os últimos autosaves e restaura deles se o save principal quebrar', async () => {
    const { storage, name } = freshStorage();
    for (let turns = 0; turns < 5; turns++) {
      await storage.saveRun(record('a', turns), { snapshot: true });
    }
    const db = await openJornadaDB(name);
    const keys = await db.getAllKeysFromIndex('snapshots', 'runId', 'a');
    expect(keys).toHaveLength(3);

    // Corrompe o save principal.
    const main = await db.get('runs', 'a');
    await db.put('runs', { ...main!, state: { ...main!.state, sceneId: 'cena-inexistente' } });
    const listing = (await storage.listRuns())[0]!;
    expect(listing.record).toBeNull();
    expect(listing.error).toMatch(/cena-inexistente/);
    expect(listing.hasSnapshots).toBe(true);

    const loaded = await storage.loadRun('a');
    expect(loaded.restoredFromSnapshot).toBe(true);
    expect(loaded.record.state.turn).toBe(8);
    expect((await storage.listRuns())[0]!.record).not.toBeNull();
  });

  it('apagar remove a jornada e os autosaves', async () => {
    const { storage, name } = freshStorage();
    await storage.saveRun(record('a'), { snapshot: true });
    await storage.deleteRun('a');
    expect(await storage.listRuns()).toEqual([]);
    const db = await openJornadaDB(name);
    expect(await db.getAllKeysFromIndex('snapshots', 'runId', 'a')).toEqual([]);
    await expect(storage.loadRun('a')).rejects.toThrow();
  });

  it('arquivar move a jornada encerrada para o histórico', async () => {
    const { storage } = freshStorage();
    const r = record('a');
    r.state.status = 'dead';
    await storage.saveRun(r, { snapshot: true });
    await storage.archiveRun(summarizeRun(r, '2026-12-06T12:00:00.000Z'));
    expect(await storage.listRuns()).toEqual([]);
    expect((await storage.listHistory()).map((h) => h.heroName)).toEqual(['Brunhilda']);
  });

  it('perfil começa vazio e é salvo', async () => {
    const { storage } = freshStorage();
    expect(await storage.getProfile()).toBeNull();
    await storage.saveProfile(newProfile('2026-12-06T00:00:00.000Z'));
    expect((await storage.getProfile())?.totals.runsStarted).toBe(0);
  });

  it('exporta e importa tudo, mantendo a versão mais recente de cada jornada', async () => {
    const source = freshStorage().storage;
    await source.saveRun(record('a', 2, '2026-12-06T12:00:00.000Z'));
    await source.saveProfile({
      ...newProfile('2026-12-01T00:00:00.000Z'),
      totals: { runsStarted: 5, victories: 1, deaths: 3 },
    });
    const backup = await source.exportAll('2026-12-06T13:00:00.000Z');

    const target = freshStorage().storage;
    await target.saveRun(record('a', 0, '2026-12-06T09:00:00.000Z'));
    await target.saveRun(record('b'));
    const result = await target.importAll(backup);
    expect(result).toEqual({ runs: 1, history: 0 });
    const runs = await target.listRuns();
    expect(runs.map((r) => r.id).sort()).toEqual(['a', 'b']);
    expect(runs.find((r) => r.id === 'a')?.record?.state.turn).toBe(4);
    expect((await target.getProfile())?.totals.runsStarted).toBe(5);

    // Importar um backup mais antigo não sobrescreve a jornada mais nova.
    const old = createBackup(null, [record('a', 0, '2026-01-01T00:00:00.000Z')], [], '');
    expect((await target.importAll(old)).runs).toBe(0);
  });

  it('sem navigator.storage, persistência é null', async () => {
    const { storage } = freshStorage();
    expect(await storage.requestPersistence()).toBeNull();
  });
});
