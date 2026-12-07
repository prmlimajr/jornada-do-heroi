import { describe, expect, it } from 'vitest';
import { Rng, createRngState } from '../core/rng';
import type { GameEvent } from '../game/events';
import type { GameState, PlayerAction } from '../game/state';
import { InvalidActionError, availableActions, newGame, step } from '../game/step';
import { testHero } from '../game/testing';
import type { CombatSpec, Scene } from '../scenes/types';
import { adjustDamage, rollDamage } from './attack';
import { requireMonster } from './combat';
import { simpleCombatPolicy } from './policy';

function arena(spec: Partial<CombatSpec> & Pick<CombatSpec, 'enemies'>): Scene[] {
  return [
    {
      id: 'arena',
      text: 'Arena.',
      choices: [
        {
          id: 'lutar',
          label: 'Lutar',
          success: {
            combat: {
              victory: { text: 'Venceu.', next: 'fim' },
              fled: { text: 'Fugiu.', next: 'fora' },
              ...spec,
            },
          },
        },
        { id: 'esperar', label: 'Esperar', success: {} },
      ],
    },
    {
      id: 'fora',
      text: 'Fora.',
      choices: [{ id: 'voltar', label: 'Voltar', success: { next: 'arena' } }],
    },
    {
      id: 'fim',
      text: 'Fim.',
      onEnter: [{ type: 'endAdventure', result: 'victory' }],
      choices: [],
    },
  ];
}

function setup(spec: Partial<CombatSpec> & Pick<CombatSpec, 'enemies'>, seed = 1) {
  const scenes = arena(spec);
  const lookup = (id: string) => scenes.find((s) => s.id === id);
  const { state } = newGame(testHero(), seed, 'teste', lookup, 'arena');
  const started = step(state, { type: 'choose', choiceId: 'lutar' }, lookup);
  const act = (s: GameState, action: PlayerAction) => step(s, action, lookup);
  return { state: started.state, events: started.events, act, lookup };
}

/** Repete uma ação até a condição valer (no máximo 200 vezes). */
function until(
  start: GameState,
  act: (s: GameState, a: PlayerAction) => { state: GameState; events: GameEvent[] },
  action: (s: GameState) => PlayerAction,
  done: (s: GameState, events: GameEvent[]) => boolean,
) {
  let state = start;
  const all: GameEvent[] = [];
  for (let i = 0; i < 200; i++) {
    const r = act(state, action(state));
    state = r.state;
    all.push(...r.events);
    if (done(state, all)) return { state, events: all };
  }
  throw new Error('Condição não alcançada');
}

describe('início do combate', () => {
  it('monta inimigos numerados, rola iniciativa e anuncia', () => {
    const { state, events } = setup({ enemies: [{ monster: 'rato-gigante', count: 2 }] });
    expect(state.combat?.enemies.map((e) => e.id)).toEqual(['rato-gigante-1', 'rato-gigante-2']);
    expect(state.combat?.order).toHaveLength(3);
    expect(events.map((e) => e.type)).toContain('combatStart');
    expect(events.map((e) => e.type)).toContain('initiative');
  });

  it('só aceita ações de combate durante o combate', () => {
    const { state, act } = setup({ enemies: [{ monster: 'rato-gigante' }] });
    expect(() => act(state, { type: 'choose', choiceId: 'esperar' })).toThrow(InvalidActionError);
    expect(availableActions(state).every((a) => a.action.type !== 'choose')).toBe(true);
  });

  it('ações de combate fora de combate são inválidas', () => {
    const scenes = arena({ enemies: [{ monster: 'rato-gigante' }] });
    const lookup = (id: string) => scenes.find((s) => s.id === id);
    const { state } = newGame(testHero(), 1, 'teste', lookup, 'arena');
    expect(() => step(state, { type: 'defend' }, lookup)).toThrow(InvalidActionError);
  });
});

describe('ações', () => {
  it('ataque corpo a corpo exige o alvo perto; avançar resolve', () => {
    const { state, act } = setup({ enemies: [{ monster: 'goblin-arqueiro', distance: 'longe' }] });
    const id = 'goblin-arqueiro-1';
    expect(() => act(state, { type: 'attack', targetId: id, weapon: 'melee' })).toThrow(
      InvalidActionError,
    );
    const ids = availableActions(state).map((a) => a.id);
    expect(ids).toContain(`approach:${id}`);
    expect(ids).not.toContain(`attack-melee:${id}`);
    const r = act(state, { type: 'approach', targetId: id });
    if (r.state.combat) expect(r.state.combat.enemies[0]?.distance).toBe('perto');
  });

  it('examinar é livre, ensina o bestiário e só vale uma vez', () => {
    const { state, act } = setup({ enemies: [{ monster: 'esqueleto' }] }, 3);
    const r = until(
      state,
      act,
      () => ({ type: 'examine', targetId: 'esqueleto-1' }),
      () => true,
    );
    expect(r.state.combat?.round).toBe(state.combat?.round);
    expect(r.events.some((e) => e.type === 'attack')).toBe(false);
    expect(r.state.combat?.examined).toEqual(['esqueleto-1']);
    const check = r.events.find((e) => e.type === 'check');
    if (check?.type === 'check' && check.success) {
      expect(r.state.bestiary.esqueleto).toEqual(
        expect.arrayContaining(['resiste:corte', 'fraco:impacto']),
      );
    }
    expect(() => act(r.state, { type: 'examine', targetId: 'esqueleto-1' })).toThrow(
      InvalidActionError,
    );
  });

  it('defender-se dá +5 na Defesa contra os ataques seguintes', () => {
    const { state, act } = setup({ enemies: [{ monster: 'rato-gigante' }] });
    const r = act(state, { type: 'defend' });
    const attack = r.events.find((e) => e.type === 'attack' && !e.byHero);
    // Anão guerreiro: 10 + Des 1 + camisão de cota 4 = 15.
    if (attack?.type === 'attack') expect(attack.defense).toBe(15 + 5);
  });

  it('recuar deixa todos os inimigos longe', () => {
    const { state, act } = setup({ enemies: [{ monster: 'goblin-arqueiro' }] }, 5);
    const r = act(state, { type: 'retreat' });
    if (r.state.combat) expect(r.state.combat.enemies[0]?.distance).toBe('longe');
  });
});

describe('fim do combate', () => {
  it('vitória dá XP dos inimigos, conta estatísticas e segue o resultado de vitória', () => {
    const { state, act } = setup({ enemies: [{ monster: 'rato-gigante', count: 2 }] });
    for (const e of state.combat!.enemies) e.hp = 1;
    const r = until(
      state,
      act,
      (s) => ({
        type: 'attack',
        targetId: s.combat!.enemies.find((e) => e.hp > 0)!.id,
        weapon: 'melee',
      }),
      (s) => s.combat === null,
    );
    expect(r.state.status).toBe('finished');
    expect(r.state.xp).toBe(20);
    expect(r.state.stats).toMatchObject({ enemiesDefeated: 2, combatsWon: 1 });
    expect(r.events).toContainEqual({ type: 'combatEnd', result: 'victory' });
  });

  it('victoryWhen encerra ao derrubar só o alvo indicado', () => {
    const { state, act } = setup({
      enemies: [
        { monster: 'aldo-enfeiticado', id: 'aldo' },
        { monster: 'caveira-sussurrante', id: 'caveira', distance: 'longe' },
      ],
      victoryWhen: ['caveira'],
    });
    state.combat!.enemies.find((e) => e.id === 'caveira')!.hp = 1;
    state.character.hp = 999;
    const r = until(
      state,
      act,
      () => ({ type: 'attack', targetId: 'caveira', weapon: 'ranged' }),
      (s) => s.combat === null,
    );
    expect(r.state.status).toBe('finished');
    expect(r.state.xp).toBe(60);
  });

  it('herói a 0 PV morre e guarda a causa', () => {
    const { state, act } = setup({ enemies: [{ monster: 'rato-gigante', count: 2 }] });
    state.character.hp = 1;
    state.difficulty = 'dificil';
    const r = until(
      state,
      act,
      () => ({ type: 'defend' }),
      (s) => s.status === 'dead',
    );
    expect(r.state.combat).toBeNull();
    expect(r.state.stats.deathCause).toMatch(/^o rato gigante \d$/);
    expect(r.events.at(-1)).toMatchObject({ type: 'death' });
    expect(availableActions(r.state)).toEqual([]);
  });

  it('fugir leva ao resultado de fuga', () => {
    const { state, act } = setup({ enemies: [{ monster: 'rato-gigante' }] });
    state.character.hp = 999;
    const r = until(
      state,
      act,
      () => ({ type: 'flee' }),
      (s) => s.combat === null,
    );
    expect(r.state.sceneId).toBe('fora');
    expect(r.events).toContainEqual({ type: 'combatEnd', result: 'fled' });
  });
});

describe('dano', () => {
  it('resistência reduz e fraqueza multiplica', () => {
    const esqueleto = requireMonster('esqueleto');
    expect(adjustDamage(esqueleto, 7, 'corte')).toEqual({ amount: 5, resisted: true, weak: false });
    expect(adjustDamage(esqueleto, 2, 'corte').amount).toBe(0);
    expect(adjustDamage(esqueleto, 5, 'impacto')).toEqual({
      amount: 7,
      resisted: false,
      weak: true,
    });
    expect(adjustDamage(esqueleto, 5, 'fogo').amount).toBe(5);
  });

  it('crítico multiplica os dados, não o bônus', () => {
    const rng = new Rng(createRngState(1));
    const values = Array.from({ length: 500 }, () => rollDamage('1d4', 2, 2, rng));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(4);
    expect(Math.max(...values)).toBeLessThanOrEqual(10);
    expect(values).toContain(10);
  });
});

describe('simpleCombatPolicy', () => {
  it('examina primeiro e depois ataca', () => {
    const { state } = setup({ enemies: [{ monster: 'rato-gigante' }] });
    expect(simpleCombatPolicy(state)).toEqual({ type: 'examine', targetId: 'rato-gigante-1' });
    state.combat!.examined.push('rato-gigante-1');
    expect(simpleCombatPolicy(state).type).toBe('attack');
  });

  it('sempre produz ações válidas até o fim do combate', () => {
    for (let seed = 0; seed < 50; seed++) {
      const arena = setup(
        { enemies: [{ monster: 'esqueleto' }, { monster: 'goblin-arqueiro', distance: 'longe' }] },
        seed,
      );
      const { act } = arena;
      let { state } = arena;
      for (let i = 0; i < 100 && state.combat; i++)
        state = act(state, simpleCombatPolicy(state)).state;
      expect(state.combat).toBeNull();
    }
  });
});
