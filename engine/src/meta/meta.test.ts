import { describe, expect, it } from 'vitest';
import { createCharacter } from '../character/create';
import { emptyDraft } from '../character/create';
import { CLASSES } from '../content/classes';
import { LEGACY_UPGRADES } from '../content/legacy';
import { RACES } from '../content/races';
import type { GameState } from '../game/state';
import { newGame, step } from '../game/step';
import { testHero } from '../game/testing';
import { simpleCombatPolicy } from '../combat/policy';
import { loadProfile, newProfile } from '../save/records';
import { loadState } from '../save/migrate';
import type { Profile } from '../save/types';
import { DIFFICULTIES, DIFFICULTY_IDS, heroFalls, type Difficulty } from './difficulty';
import {
  buyUpgrade,
  isLocked,
  legacyAvailable,
  legacyBreakdown,
  recordEnding,
  startRun,
  startingBonuses,
} from './legacy';

const NOW = '2026-12-07T12:00:00.000Z';

const rich = (points = 500): Profile => ({
  ...newProfile(NOW),
  legacy: { earned: points, spent: 0 },
});

/** Luta contra ratos até acabar (ou cair), com a política simples. */
function fight(difficulty: Difficulty, seed: number) {
  let { state } = newGame(testHero(), seed, 'masmorra', undefined, undefined, { difficulty });
  state = { ...state, character: { ...state.character, hp: 4 } };
  const gate = Object.values(state.dungeon!.scenes).find((s) =>
    s.choices.some((c) => c.success.combat),
  )!;
  state = { ...state, sceneId: gate.id };
  const choice = gate.choices.find((c) => c.success.combat)!;
  state = step(state, { type: 'choose', choiceId: choice.id }).state;
  for (let i = 0; i < 200 && state.combat; i++) {
    state = step(state, simpleCombatPolicy(state, { healBelow: 0 })).state;
  }
  return state;
}

describe('dificuldade', () => {
  it('fica no estado, Normal por padrão', () => {
    expect(newGame(testHero(), 1, 'mundo').state.difficulty).toBe('normal');
    const hard = newGame(testHero(), 1, 'mundo', undefined, undefined, { difficulty: 'dificil' });
    expect(hard.state.difficulty).toBe('dificil');
  });

  it('inimigos ficam mais fortes ou mais fracos', () => {
    const hp = (d: Difficulty) => {
      const { state } = newGame(testHero(), 3, 'masmorra', undefined, undefined, { difficulty: d });
      const gate = Object.values(state.dungeon!.scenes).find((s) =>
        s.choices.some((c) => c.success.combat),
      )!;
      const choice = gate.choices.find((c) => c.success.combat)!;
      const fought = step({ ...state, sceneId: gate.id }, { type: 'choose', choiceId: choice.id });
      return fought.state.combat?.enemies.reduce((sum, e) => sum + e.maxHp, 0) ?? 0;
    };
    expect(hp('facil')).toBeLessThan(hp('normal'));
    expect(hp('lendario')).toBeGreaterThan(hp('dificil'));
    expect(hp('dificil')).toBeGreaterThan(hp('normal'));
  });

  it('Fácil sempre resgata; Normal resgata uma vez; Difícil mata', () => {
    const fall = (d: Difficulty, rescues = 0) => {
      const state = structuredState(d);
      state.stats.rescues = rescues;
      state.gold = 100;
      state.character.hp = 0;
      const events: never[] = [];
      const alive = heroFalls(state, 'o teste', events);
      return { alive, state };
    };
    expect(fall('facil', 5).alive).toBe(true);
    const normal = fall('normal');
    expect(normal.alive).toBe(true);
    expect(normal.state.character.hp).toBe(1);
    expect(normal.state.gold).toBe(50);
    expect(fall('normal', 1).alive).toBe(false);
    expect(fall('dificil').alive).toBe(false);
    expect(fall('dificil').state.status).toBe('dead');
  });

  it('no combate, o resgate encerra a luta como uma fuga', () => {
    let rescued = 0;
    for (let seed = 0; seed < 30; seed++) {
      const state = fight('facil', seed);
      if (state.stats.rescues > 0) {
        rescued++;
        expect(state.status).toBe('playing');
        expect(state.combat).toBeNull();
        expect(state.character.hp).toBeGreaterThan(0);
      }
    }
    expect(rescued).toBeGreaterThan(0);
  });

  it('o ouro ganho muda com a dificuldade', () => {
    const gold = (d: Difficulty) =>
      newGame(testHero(), 1, 'mundo', undefined, undefined, { difficulty: d }).state.gold;
    expect(gold('facil')).toBeGreaterThan(gold('normal'));
    expect(gold('lendario')).toBeLessThan(gold('normal'));
  });

  it('todas têm texto e multiplicador de legado', () => {
    for (const id of DIFFICULTY_IDS) {
      expect(DIFFICULTIES[id].label.length).toBeGreaterThan(0);
      expect(DIFFICULTIES[id].legacy).toBeGreaterThan(0);
    }
  });
});

function structuredState(difficulty: Difficulty): GameState {
  const { state } = newGame(testHero(), 1, 'mundo', undefined, undefined, { difficulty });
  return JSON.parse(JSON.stringify(state)) as GameState;
}

describe('legado', () => {
  it('pontua nível, chefes, inimigos, missões, regiões e vitória, com a dificuldade', () => {
    const state = structuredState('normal');
    state.status = 'dead';
    state.character.level = 6;
    state.stats.bossesDefeated = 2;
    state.stats.enemiesDefeated = 23;
    state.world!.questsDone = 3;
    state.world!.visited = ['vale', 'mata'];
    const normal = legacyBreakdown(state);
    expect(normal.base).toBe(10 + 6 + 4 + 3 + 5);
    expect(normal.total).toBe(28);
    expect(legacyBreakdown({ ...state, difficulty: 'lendario' }).total).toBe(56);
    expect(legacyBreakdown({ ...state, difficulty: 'facil' }).total).toBe(14);
    const won = { ...state, status: 'finished' as const, result: 'victory' as const };
    expect(legacyBreakdown(won).base).toBe(normal.base + 10);
  });

  it('aposentar logo de saída não rende nada', () => {
    const state = structuredState('dificil');
    const retired = { ...state, status: 'finished' as const, result: 'victory' as const };
    expect(legacyBreakdown(retired).total).toBe(0);
    expect(legacyBreakdown({ ...retired, turn: 40 }).total).toBe(1);
  });

  it('o fim da jornada soma pontos e guarda a herança', () => {
    const state = structuredState('normal');
    state.status = 'dead';
    state.character.level = 4;
    state.character.inventory.push({ itemId: 'espada-longa-1', qty: 1 });
    const profile = recordEnding(newProfile(NOW), state, 'run-1');
    expect(profile.totals.deaths).toBe(1);
    expect(legacyAvailable(profile)).toBe(legacyBreakdown(state).total);
    expect(profile.heirlooms).toEqual([
      { id: 'run-1', itemId: 'espada-longa-1', heroName: 'Teste' },
    ]);
  });

  it('a loja cobra, sobe de nível e recusa sem pontos ou no máximo', () => {
    let profile = rich(45);
    profile = buyUpgrade(profile, 'bolsa-de-familia');
    profile = buyUpgrade(profile, 'bolsa-de-familia');
    expect(legacyAvailable(profile)).toBe(15);
    expect(() => buyUpgrade(profile, 'bolsa-de-familia')).toThrow('insuficientes');
    expect(startingBonuses(profile).gold).toBe(50);
    profile = buyUpgrade({ ...profile, legacy: { earned: 500, spent: 0 } }, 'bolsa-de-familia');
    expect(() => buyUpgrade(profile, 'bolsa-de-familia')).toThrow('completa');
  });

  it('raças, classes e o Lendário começam bloqueados e a compra libera', () => {
    expect(isLocked(null, 'raca', 'humano')).toBe(false);
    expect(isLocked(null, 'raca', 'meio-orc')).toBe(true);
    expect(isLocked(null, 'classe', 'clerigo')).toBe(true);
    expect(isLocked(null, 'dificuldade', 'lendario')).toBe(true);
    const profile = buyUpgrade(rich(), 'classe-clerigo');
    expect(isLocked(profile, 'classe', 'clerigo')).toBe(false);
  });

  it('toda melhoria que libera algo aponta para conteúdo que existe', () => {
    for (const u of LEGACY_UPGRADES) {
      if (u.kind === 'raca') expect(RACES.some((r) => r.id === u.unlocks)).toBe(true);
      if (u.kind === 'classe') expect(CLASSES.some((c) => c.id === u.unlocks)).toBe(true);
      if (u.kind === 'dificuldade') expect(u.unlocks! in DIFFICULTIES).toBe(true);
      expect(u.costs.length).toBeGreaterThan(0);
    }
  });

  it('a nova jornada leva ouro, poções e a herança escolhida', () => {
    let profile = rich();
    for (const id of ['bolsa-de-familia', 'pocoes-da-avo', 'cofre-da-familia']) {
      profile = buyUpgrade(profile, id);
    }
    profile = {
      ...profile,
      heirlooms: [{ id: 'h1', itemId: 'espada-longa-2', heroName: 'Hilda' }],
    };
    const plain = newGame(testHero(), 9, 'mundo').state;
    const run = startRun(testHero(), 9, 'mundo', profile, {
      difficulty: 'normal',
      heirloomId: 'h1',
    });
    expect(run.state.gold).toBe(plain.gold + 25);
    const potions = (s: GameState) =>
      s.character.inventory.find((i) => i.itemId === 'pocao-de-cura')?.qty ?? 0;
    expect(potions(run.state)).toBe(potions(plain) + 1);
    expect(run.state.character.equipment.melee).toBe('espada-longa-2');
    expect(run.profile!.heirlooms).toEqual([]);
  });

  it('não começa com raça, classe ou dificuldade bloqueada', () => {
    const draft = { ...emptyDraft(), name: 'Grom', raceId: 'meio-orc', classId: 'clerigo' };
    const created = createCharacter({
      ...draft,
      baseAttributes: { for: 2, des: 1, con: 2, int: 0, sab: 3, car: 1 },
      classSkillChoices: ['luta', 'percepcao'],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(() => startRun(created.character, 1, 'mundo', null, { difficulty: 'normal' })).toThrow();
    expect(() => startRun(testHero(), 1, 'mundo', null, { difficulty: 'lendario' })).toThrow(
      'Dificuldade',
    );
    let profile = rich();
    for (const id of ['raca-meio-orc', 'classe-clerigo']) profile = buyUpgrade(profile, id);
    const run = startRun(created.character, 1, 'mundo', profile, { difficulty: 'normal' });
    expect(run.state.character.classId).toBe('clerigo');
  });
});

describe('saves da fase 10', () => {
  it('perfil da versão 1 ganha legado zerado', () => {
    const old = { version: 1, createdAt: NOW, totals: { runsStarted: 3, victories: 1, deaths: 2 } };
    const profile = loadProfile(old)!;
    expect(profile.totals.deaths).toBe(2);
    expect(profile.legacy).toEqual({ earned: 0, spent: 0 });
    expect(profile.upgrades).toEqual({});
    expect(profile.heirlooms).toEqual([]);
  });

  it('jornada da versão 6 vira Normal, com o resgate já usado', () => {
    const state = structuredState('normal') as unknown as Record<string, unknown>;
    const old: Record<string, unknown> = { ...state, version: 6 };
    delete old.difficulty;
    const stats = { ...(state.stats as Record<string, unknown>) };
    delete stats.bossesDefeated;
    delete stats.rescues;
    old.stats = stats;
    const loaded = loadState(old);
    expect(loaded.difficulty).toBe('normal');
    expect(loaded.stats.rescues).toBe(1);
    expect(loaded.stats.bossesDefeated).toBe(0);
  });
});
