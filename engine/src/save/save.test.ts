import { describe, expect, it } from 'vitest';
import { simpleCombatPolicy } from '../combat/policy';
import { SAVE_VERSION, type GameState, type PlayerAction } from '../game/state';
import { availableActions, newGame, step } from '../game/step';
import { testHero } from '../game/testing';
import { SaveError, checkContent, loadState, migrateState, type Migration } from './migrate';
import {
  createBackup,
  loadRunRecord,
  makeRunRecord,
  mergeProfiles,
  newProfile,
  parseBackup,
  summarizeRun,
} from './records';
import { recordEnding } from '../meta/legacy';
import { MAX_LOG_LINES } from './types';

const NOW = '2026-12-06T12:00:00.000Z';

/** Joga até entrar no combate dos ratos (porão), devolvendo o estado no meio da luta. */
function midCombatState(): GameState {
  let { state } = newGame(testHero(), 'save-test');
  const path = ['procurar-entrada', 'porao', 'lutar'];
  for (const choiceId of path) {
    for (let i = 0; i < 30; i++) {
      const available = availableActions(state).some((a) => a.id === choiceId);
      if (!available) break;
      const before = state.sceneId;
      state = step(state, { type: 'choose', choiceId }).state;
      if (state.sceneId !== before || state.combat) break;
    }
  }
  expect(state.combat).not.toBeNull();
  return step(state, simpleCombatPolicy(state)).state; // examina (ação livre)
}

/** Continua uma partida com a política de combate e escolhas fixas, por N passos. */
function playOn(start: GameState, steps: number): { state: GameState; log: string[] } {
  let state = start;
  const log: string[] = [];
  for (let i = 0; i < steps && state.status === 'playing'; i++) {
    const action: PlayerAction = state.combat
      ? simpleCombatPolicy(state)
      : availableActions(state).filter((a) => !a.locked)[0]!.action;
    const r = step(state, action);
    state = r.state;
    log.push(JSON.stringify(r.events));
  }
  return { state, log };
}

describe('salvar e carregar', () => {
  it('ida e volta por JSON preserva o estado inteiro, inclusive o RNG e o combate', () => {
    const state = midCombatState();
    const loaded = loadState(JSON.parse(JSON.stringify(state)));
    expect(loaded).toEqual(state);
  });

  it('a partida carregada continua idêntica à original', () => {
    const state = midCombatState();
    const loaded = loadState(JSON.parse(JSON.stringify(state)));
    expect(playOn(loaded, 40)).toEqual(playOn(state, 40));
  });

  it('o registro da jornada guarda só as últimas linhas do log', () => {
    const lines = Array.from({ length: MAX_LOG_LINES + 50 }, (_, i) => ({
      kind: 'narration',
      text: `linha ${i}`,
    }));
    const record = makeRunRecord('r1', midCombatState(), lines, NOW, NOW);
    expect(record.log).toHaveLength(MAX_LOG_LINES);
    expect(record.log.at(-1)?.text).toBe(`linha ${MAX_LOG_LINES + 49}`);
    expect(loadRunRecord(JSON.parse(JSON.stringify(record)))).toEqual(record);
  });
});

describe('migrações', () => {
  const v1 = (): Record<string, unknown> => {
    const raw = JSON.parse(JSON.stringify(newGame(testHero(), 1).state)) as Record<string, unknown>;
    const character = raw.character as Record<string, unknown>;
    delete character.inventory;
    delete character.equipment;
    delete raw.dungeon;
    return { ...raw, version: 1 };
  };

  /** Estado atual marcado como versão 1, para testar o mecanismo com migrações fictícias. */
  const asV1 = (): Record<string, unknown> => ({
    ...(JSON.parse(JSON.stringify(newGame(testHero(), 1).state)) as Record<string, unknown>),
    version: 1,
  });

  it('1 → 4: dá o kit inicial da classe, já equipado, prepara os poderes e a masmorra', () => {
    const migrated = migrateState(v1());
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.character.equipment).toEqual({
      melee: 'espada-longa',
      ranged: 'azagaia',
      armor: 'camisao-de-cota',
      shield: null,
    });
    expect(migrated.character.inventory).toContainEqual({ itemId: 'pocao-de-cura', qty: 1 });
    // 2 → 3: sem poderes escolhidos nem escolhas pendentes.
    expect(migrated.character.powers).toEqual([]);
    expect(migrated.pendingChoices).toEqual([]);
    // 3 → 4: fora de masmorra procedural.
    expect(migrated.dungeon).toBeNull();
    expect(checkContent(migrated)).toEqual([]);
  });

  it('aplica as migrações em sequência até a versão alvo', () => {
    const migrations: Migration[] = [
      (d) => ({ ...d, novoCampo: 'v2' }),
      (d) => ({ ...d, novoCampo: `${String(d.novoCampo)}→v3` }),
    ];
    const migrated = migrateState(asV1(), migrations, 3) as unknown as Record<string, unknown>;
    expect(migrated.version).toBe(3);
    expect(migrated.novoCampo).toBe('v2→v3');
  });

  it('acusa migração faltando e save de versão mais nova', () => {
    expect(() => migrateState(v1(), [], 2)).toThrow(/Falta a migração/);
    expect(() => migrateState({ ...v1(), version: 99 })).toThrow(/mais nova/);
  });

  it('rejeita lixo e saves truncados', () => {
    expect(() => migrateState(null)).toThrow(SaveError);
    expect(() => migrateState({ version: 1 })).toThrow(/character/);
    const broken = v1();
    delete broken.rng;
    expect(() => migrateState(broken)).toThrow(/rng/);
  });

  it('não altera o objeto recebido', () => {
    const raw = asV1();
    const copy = JSON.stringify(raw);
    migrateState(raw, [(d) => ({ ...d, x: 1 })], 2);
    expect(JSON.stringify(raw)).toBe(copy);
  });
});

describe('conteúdo do save', () => {
  it('acusa cena, classe ou monstro que não existem mais', () => {
    const state = midCombatState();
    expect(checkContent(state)).toEqual([]);
    const broken = { ...state, sceneId: 'cripta.sumiu' };
    broken.character = { ...state.character, classId: 'bardo' };
    broken.combat = {
      ...state.combat!,
      enemies: [{ ...state.combat!.enemies[0]!, monsterId: 'x' }],
    };
    const problems = checkContent(broken);
    expect(problems).toHaveLength(3);
    expect(() => loadState(broken)).toThrow(SaveError);
  });
});

describe('resumo e perfil', () => {
  it('resume uma jornada encerrada e atualiza os totais', () => {
    const state = midCombatState();
    state.status = 'dead';
    state.stats.deathCause = 'o rato gigante 1';
    const summary = summarizeRun(makeRunRecord('r1', state, [], NOW, NOW), NOW);
    expect(summary).toMatchObject({
      id: 'r1',
      heroName: 'Teste',
      status: 'dead',
      deathCause: 'o rato gigante 1',
    });
    expect(recordEnding(newProfile(NOW), state).totals.deaths).toBe(1);
  });

  it('não resume jornadas em andamento', () => {
    expect(() => summarizeRun(makeRunRecord('r1', midCombatState(), [], NOW, NOW), NOW)).toThrow();
  });

  it('mescla perfis pelo maior total', () => {
    const a = { ...newProfile(NOW), totals: { runsStarted: 3, victories: 1, deaths: 2 } };
    const b = { ...newProfile('2020-01-01'), totals: { runsStarted: 1, victories: 4, deaths: 0 } };
    expect(mergeProfiles(a, b)).toMatchObject({
      createdAt: '2020-01-01',
      totals: { runsStarted: 3, victories: 4, deaths: 2 },
    });
    expect(mergeProfiles(null, b)).toBe(b);
  });
});

describe('backup', () => {
  it('ida e volta de um backup completo', () => {
    const record = makeRunRecord(
      'r1',
      midCombatState(),
      [{ kind: 'narration', text: 'oi' }],
      NOW,
      NOW,
    );
    const backup = createBackup(newProfile(NOW), [record], [], NOW);
    const { backup: parsed, problems } = parseBackup(JSON.stringify(backup));
    expect(problems).toEqual([]);
    expect(parsed).toEqual(backup);
  });

  it('descarta jornadas quebradas e informa', () => {
    const good = makeRunRecord('r1', midCombatState(), [], NOW, NOW);
    const bad = { ...good, id: 'r2', state: { ...good.state, sceneId: 'nada' } };
    const { backup, problems } = parseBackup(
      JSON.stringify(createBackup(null, [good, bad], [], NOW)),
    );
    expect(backup.runs.map((r) => r.id)).toEqual(['r1']);
    expect(problems[0]).toMatch(/Teste.*nada/);
  });

  it('rejeita arquivos que não são backups', () => {
    expect(() => parseBackup('isto não é json')).toThrow(/JSON/);
    expect(() => parseBackup('{"format":"outro-jogo"}')).toThrow(/não é um backup/);
    expect(() => parseBackup(JSON.stringify({ format: 'jornada-do-heroi', version: 999 }))).toThrow(
      /mais nova/,
    );
  });
});
