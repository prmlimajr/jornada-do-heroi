import { describe, expect, it } from 'vitest';
import { defense, maxHp, maxMp, skillBonus } from '../character/derive';
import type { Character } from '../character/types';
import { combatActions } from '../combat/actions';
import { heroSpells, sneakDice } from '../combat/attack';
import { heroDefense } from '../combat/combat';
import { POWERS } from '../content/powers';
import type { GameState } from '../game/state';
import { InvalidActionError, availableActions, newGame, step } from '../game/step';
import { testHero } from '../game/testing';
import type { Scene } from '../scenes/types';
import { canTakePower, eligiblePowers, xpForLevel } from './levels';

const scenes: Scene[] = [
  {
    id: 'inicio',
    text: 'Início.',
    choices: [
      { id: 'xp', label: 'Ganhar XP', success: { effects: [{ type: 'addXp', amount: 100 }] } },
      {
        id: 'muito-xp',
        label: 'Muito XP',
        success: { effects: [{ type: 'addXp', amount: 1000 }] },
      },
      {
        id: 'ratos',
        label: 'Lutar com ratos',
        success: { combat: { enemies: [{ monster: 'rato-gigante', count: 3 }], victory: {} } },
      },
      {
        id: 'esqueleto',
        label: 'Lutar com o esqueleto',
        success: { combat: { enemies: [{ monster: 'esqueleto' }], victory: {} } },
      },
    ],
  },
];
const lookup = (id: string) => scenes.find((s) => s.id === id);
const start = (hero: Character = testHero(), seed: number | string = 1) =>
  newGame(hero, seed, 'teste', lookup, 'inicio').state;
const choose = (state: GameState, choiceId: string) =>
  step(state, { type: 'choose', choiceId }, lookup);

/** Escolhe sempre a primeira opção de nível até não haver mais pendências. */
function resolveAll(state: GameState): GameState {
  while (state.pendingChoices.length > 0) {
    state = step(state, availableActions(state, lookup)[0]!.action, lookup).state;
  }
  return state;
}

describe('subida de nível', () => {
  it('ao atingir o XP, sobe o nível, os PV e PM, e oferece 3 poderes', () => {
    const hero = testHero();
    const { state, events } = choose(start(hero), 'xp');
    expect(state.character.level).toBe(2);
    const gainedHp = maxHp(state.character) - maxHp(hero);
    expect(gainedHp).toBeGreaterThanOrEqual(5);
    expect(state.character.hp).toBe(hero.hp + gainedHp);
    expect(state.character.mp).toBe(hero.mp + 3);
    expect(events).toContainEqual({ type: 'levelUp', level: 2, hp: gainedHp, mp: 3 });
    const pending = state.pendingChoices[0];
    expect(pending?.kind).toBe('power');
    expect(pending?.kind === 'power' && pending.options).toHaveLength(3);
  });

  it('com escolha pendente, as escolhas da cena ficam bloqueadas', () => {
    const { state } = choose(start(), 'xp');
    const actions = availableActions(state, lookup);
    expect(actions.every((a) => a.id.startsWith('levelup:power:'))).toBe(true);
    expect(() => choose(state, 'xp')).toThrow(InvalidActionError);
  });

  it('escolher o poder o aplica e libera a cena', () => {
    const { state } = choose(start(), 'xp');
    const pick = availableActions(state, lookup)[0]!;
    const r = step(state, pick.action, lookup);
    expect(r.state.character.powers).toHaveLength(1);
    expect(r.state.pendingChoices).toEqual([]);
    expect(r.events[0]).toMatchObject({ type: 'power' });
    expect(availableActions(r.state, lookup).map((a) => a.id)).toContain('xp');
  });

  it('com muito XP, sobe um nível por vez até o máximo (5), com atributo no 4', () => {
    let { state } = choose(start(), 'muito-xp');
    const kinds: string[] = [];
    while (state.pendingChoices.length > 0) {
      kinds.push(state.pendingChoices[0]!.kind);
      state = step(state, availableActions(state, lookup)[0]!.action, lookup).state;
    }
    expect(state.character.level).toBe(5);
    expect(kinds).toEqual(['power', 'power', 'attribute', 'power', 'power']);
    expect(state.character.powers).toHaveLength(4);
    expect(state.character.hp).toBe(maxHp(state.character));
    expect(xpForLevel(6)).toBeNull();
  });

  it('o atributo do nível 4 sobe de verdade (Força +1)', () => {
    let { state } = choose(start(), 'muito-xp');
    while (state.pendingChoices[0]?.kind !== 'attribute') {
      state = step(state, availableActions(state, lookup)[0]!.action, lookup).state;
    }
    const before = state.character.baseAttributes.for;
    state = step(state, { type: 'raiseAttribute', attribute: 'for' }, lookup).state;
    expect(state.character.baseAttributes.for).toBe(before + 1);
  });

  it('não sobe de nível no meio do combate', () => {
    let state = start();
    state = choose(state, 'esqueleto').state;
    state.xp = 500;
    const r = step(state, { type: 'defend' }, lookup);
    expect(r.state.character.level).toBe(1);
  });
});

describe('poderes oferecidos', () => {
  it('só da classe ou gerais, sem os que já tem nem os automáticos', () => {
    const hero = testHero({ level: 3 });
    const ids = eligiblePowers(hero).map((p) => p.id);
    expect(ids).toContain('golpe-devastador');
    expect(ids).toContain('vigor');
    expect(ids).not.toContain('truque-sujo');
    expect(ids).not.toContain('ataque-especial');
  });

  it('respeitam nível e pré-requisitos', () => {
    const rogue = testHero({ classId: 'ladino', level: 2 });
    const furtivo = POWERS.find((p) => p.id === 'furtivo-aprimorado')!;
    expect(canTakePower(rogue, furtivo)).toBe(false);
    expect(canTakePower({ ...rogue, level: 3 }, furtivo)).toBe(true);
  });
});

describe('efeitos dos poderes', () => {
  it('passivos somam nos derivados', () => {
    const base = testHero({ level: 3 });
    const tough = testHero({ level: 3, powers: ['vigor', 'pele-de-ferro', 'olhos-atentos'] });
    expect(maxHp(tough)).toBe(maxHp(base) + 3);
    expect(defense(tough)).toBe(defense(base) + 2);
    expect(skillBonus(tough, 'percepcao')).toBe(skillBonus(base, 'percepcao') + 2);
    const mage = testHero({ classId: 'arcanista', level: 2, powers: ['reserva-mistica'] });
    expect(maxMp(mage)).toBe(maxMp({ ...mage, powers: [] }) + 2);
  });

  it('ataque furtivo cresce com o aprimorado; magias vêm dos poderes', () => {
    expect(sneakDice(testHero({ classId: 'ladino' }))).toBe('1d6');
    expect(
      sneakDice(testHero({ classId: 'ladino', level: 3, powers: ['furtivo-aprimorado'] })),
    ).toBe('2d6');
    expect(sneakDice(testHero())).toBeNull();
    const mage = testHero({ classId: 'arcanista', powers: ['seta-infalivel'] });
    expect(heroSpells(mage).map((s) => s.id)).toEqual(['raio-arcano', 'seta-infalivel']);
  });

  it('técnica com dado extra aparece e gasta PM', () => {
    let state = start(testHero({ powers: ['golpe-devastador'], mp: 3 }));
    state = choose(state, 'esqueleto').state;
    const golpe = combatActions(state).find((a) => a.id.startsWith('technique:golpe-devastador'));
    expect(golpe?.detail).toContain('+1d8');
    const r = step(state, golpe!.action, lookup);
    expect(r.state.character.mp).toBe(1);
  });

  it('truque sujo atordoa: o alvo perde o turno', () => {
    // Procura uma seed em que o truque acerta.
    for (let seed = 0; seed < 50; seed++) {
      const hero = testHero({ classId: 'ladino', powers: ['truque-sujo'], mp: 4 });
      let state = start(hero, seed);
      state = choose(state, 'esqueleto').state;
      const trick = combatActions(state).find((a) => a.id.startsWith('technique:truque-sujo'))!;
      const r = step(state, trick.action, lookup);
      const hit = r.events.some((e) => e.type === 'narration' && /atordoado/.test(e.text));
      if (!hit || !r.state.combat) continue;
      expect(r.events.some((e) => e.type === 'attack' && !e.byHero)).toBe(false);
      return;
    }
    throw new Error('O truque nunca acertou em 50 seeds.');
  });

  it('armadura arcana sobe a Defesa até o fim do combate', () => {
    let state = start(testHero({ classId: 'arcanista', powers: ['armadura-arcana'], mp: 6 }));
    state = choose(state, 'esqueleto').state;
    const before = heroDefense(state);
    const r = step(state, { type: 'usePower', powerId: 'armadura-arcana' }, lookup);
    if (r.state.combat) expect(heroDefense(r.state)).toBe(before + 4);
    expect(combatActions(r.state).some((a) => a.id === 'power:armadura-arcana')).toBe(false);
  });

  it('segundo fôlego cura', () => {
    let state = start(testHero({ powers: ['segundo-folego'], hp: 5, mp: 3 }));
    state = choose(state, 'esqueleto').state;
    const r = step(state, { type: 'usePower', powerId: 'segundo-folego' }, lookup);
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'heal' }));
  });

  it('explosão arcana atinge todos os inimigos', () => {
    let state = start(
      testHero({ classId: 'arcanista', level: 3, powers: ['explosao-arcana'], mp: 18 }),
    );
    state = choose(state, 'ratos').state;
    const blast = combatActions(state).find((a) => a.id === 'cast:explosao-arcana')!;
    const r = step(state, blast.action, lookup);
    const hits = r.events.filter((e) => e.type === 'attack' && e.byHero);
    expect(hits).toHaveLength(3);
  });

  it('passo ágil: recuar não gasta o turno', () => {
    let state = start(testHero({ classId: 'ladino', powers: ['passo-agil'] }));
    state = choose(state, 'esqueleto').state;
    const r = step(state, { type: 'retreat' }, lookup);
    expect(r.events.some((e) => e.type === 'attack' && !e.byHero)).toBe(false);
    expect(r.state.combat?.round).toBe(state.combat?.round);
  });

  it('o jogo inteiro chega ao nível 5 escolhendo poderes', () => {
    let { state } = choose(start(), 'muito-xp');
    state = resolveAll(state);
    expect(state.character.level).toBe(5);
  });
});

describe('opções de técnica', () => {
  it('técnica à distância com inimigo perto mostra a penalidade', () => {
    const scene: Scene = {
      id: 'dupla',
      text: '.',
      choices: [
        {
          id: 'lutar',
          label: 'Lutar',
          success: {
            combat: {
              enemies: [
                { monster: 'rato-gigante' },
                { monster: 'goblin-arqueiro', distance: 'longe' },
              ],
              victory: {},
            },
          },
        },
      ],
    };
    const look = (id: string) => (id === 'dupla' ? scene : undefined);
    let { state } = newGame(testHero({ mp: 3 }), 1, 'teste', look, 'dupla');
    state = step(state, { type: 'choose', choiceId: 'lutar' }, look).state;
    const views = combatActions(state);
    const plain = views.find((a) => a.id === 'attack-ranged:goblin-arqueiro-1')!;
    const special = views.find((a) => a.id === 'technique:ataque-especial:goblin-arqueiro-1')!;
    const bonusOf = (detail: string | null) => Number(/Pontaria ([+−-]?\d+)/.exec(detail!)![1]);
    expect(bonusOf(special.detail)).toBe(bonusOf(plain.detail) + 4);
    expect(special.detail).toContain('inimigo perto');
  });
});
