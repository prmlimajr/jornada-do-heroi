import { describe, expect, it } from 'vitest';
import { defense, skillBonus } from '../character/derive';
import { combatActions } from '../combat/actions';
import { Rng, createRngState } from '../core/rng';
import { getLootTable } from '../content/tables/loot';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import { allActions, newGame, step, InvalidActionError } from '../game/step';
import { testHero } from '../game/testing';
import type { Scene } from '../scenes/types';
import { inventoryView } from './actions';
import {
  addItems,
  carryCapacity,
  cannotEquip,
  equipItem,
  itemCount,
  removeItems,
  usedSlots,
} from './inventory';
import { rollTable, type Loot } from './loot';

const scenes: Scene[] = [
  {
    id: 'inicio',
    text: 'Início.',
    choices: [
      {
        id: 'bau',
        label: 'Abrir o baú',
        once: true,
        success: {
          effects: [
            { type: 'addItem', itemId: 'machado-de-guerra' },
            { type: 'addItem', itemId: 'pocao-de-cura', qty: 2 },
          ],
        },
      },
      {
        id: 'porta',
        label: 'Abrir a porta com a maça',
        requires: [{ type: 'hasItem', itemId: 'maca' }],
        success: { effects: [{ type: 'removeItem', itemId: 'maca' }] },
      },
      {
        id: 'esqueleto',
        label: 'Lutar com o esqueleto',
        success: { combat: { enemies: [{ monster: 'esqueleto' }], victory: {} } },
      },
      {
        id: 'ratos',
        label: 'Lutar com os ratos',
        success: { combat: { enemies: [{ monster: 'rato-gigante', count: 2 }], victory: {} } },
      },
      {
        id: 'tesouro',
        label: 'Revirar o tesouro',
        success: { effects: [{ type: 'rollLoot', table: 'nd-2', times: 20 }] },
      },
    ],
  },
];
const lookup = (id: string) => scenes.find((s) => s.id === id);
const start = (hero = testHero(), seed: number | string = 1) =>
  newGame(hero, seed, 'teste', lookup, 'inicio').state;

const choose = (state: GameState, choiceId: string) =>
  step(state, { type: 'choose', choiceId }, lookup);

describe('equipamento e derivados', () => {
  it('a Defesa vem da armadura e do escudo equipados', () => {
    const hero = testHero();
    const base = defense(hero);
    const events: GameEvent[] = [];
    addItems(hero, 'escudo-leve', 1, events);
    equipItem(hero, 'escudo-leve', events);
    expect(defense(hero)).toBe(base + 1);
    hero.equipment.armor = null;
    expect(defense(hero)).toBe(base + 1 - 4);
  });

  it('armadura pesada ignora a Destreza', () => {
    const hero = testHero();
    addItems(hero, 'brunea', 1, []);
    equipItem(hero, 'brunea', []);
    expect(defense(hero)).toBe(10 + 5);
  });

  it('a penalidade de armadura reduz Acrobacia, Furtividade e Ladinagem', () => {
    const hero = testHero();
    const withArmor = skillBonus(hero, 'furtividade');
    const athletics = skillBonus(hero, 'atletismo');
    hero.equipment.armor = null;
    expect(skillBonus(hero, 'furtividade')).toBe(withArmor + 2);
    expect(skillBonus(hero, 'atletismo')).toBe(athletics);
  });

  it('sem proficiência, não equipa', () => {
    const hero = testHero({ classId: 'arcanista' });
    addItems(hero, 'espada-longa', 1, []);
    expect(cannotEquip(hero, 'espada-longa')).toMatch(/armas marciais/);
    expect(() => equipItem(hero, 'espada-longa', [])).toThrow();
  });

  it('arma de duas mãos guarda o escudo', () => {
    const hero = testHero();
    addItems(hero, 'escudo-leve', 1, []);
    addItems(hero, 'machado-de-guerra', 1, []);
    equipItem(hero, 'escudo-leve', []);
    const events: GameEvent[] = [];
    equipItem(hero, 'machado-de-guerra', events);
    expect(hero.equipment).toMatchObject({ melee: 'machado-de-guerra', shield: null });
    expect(events).toContainEqual({ type: 'equip', item: 'o escudo leve', equipped: false });
  });

  it('remover o último item equipado o desequipa', () => {
    const hero = testHero();
    removeItems(hero, 'espada-longa', 1);
    expect(hero.equipment.melee).toBeNull();
    expect(itemCount(hero, 'espada-longa')).toBe(0);
  });
});

describe('capacidade', () => {
  it('é 10 + 2 × Força', () => {
    expect(carryCapacity(testHero())).toBe(10 + 2 * 3);
  });

  it('o que não cabe fica para trás', () => {
    const hero = testHero();
    const free = carryCapacity(hero) - usedSlots(hero);
    const events: GameEvent[] = [];
    const added = addItems(hero, 'brunea', 10, events);
    expect(added).toBe(Math.floor(free / 5));
    expect(events.at(-1)).toMatchObject({ type: 'item', change: 'leftBehind' });
    expect(usedSlots(hero)).toBeLessThanOrEqual(carryCapacity(hero));
  });
});

describe('ações de item no step', () => {
  it('equipar uma arma melhor muda o dano oferecido no combate', () => {
    let state = start();
    ({ state } = choose(state, 'bau'));
    expect(itemCount(state.character, 'machado-de-guerra')).toBe(1);
    ({ state } = step(state, { type: 'equip', itemId: 'machado-de-guerra' }, lookup));
    expect(state.character.equipment.melee).toBe('machado-de-guerra');
    ({ state } = choose(state, 'esqueleto'));
    const attack = combatActions(state).find((a) => a.id.startsWith('attack-melee'));
    expect(attack?.label).toContain('machado de guerra');
    expect(attack?.detail).toContain('1d12+3');
  });

  it('poção fora de combate cura e é gasta', () => {
    let state = start(testHero({ hp: 10 }));
    ({ state } = choose(state, 'bau'));
    const r = step(state, { type: 'useItem', itemId: 'pocao-de-cura' }, lookup);
    expect(r.state.character.hp).toBeGreaterThan(10);
    expect(itemCount(r.state.character, 'pocao-de-cura')).toBe(2);
    expect(r.events[0]).toEqual({ type: 'item', change: 'use', item: 'a poção de cura' });
  });

  it('poção em combate gasta o turno; equipar em combate não vale', () => {
    let state = start(testHero({ hp: 10 }));
    ({ state } = choose(state, 'esqueleto'));
    const use = combatActions(state).find((a) => a.id === 'item:use:pocao-de-cura');
    expect(use?.detail).toContain('turno inteiro');
    const r = step(state, use!.action, lookup);
    expect(r.events.some((e) => e.type === 'attack' && !e.byHero)).toBe(true);
    expect(() => step(state, { type: 'equip', itemId: 'azagaia' }, lookup)).toThrow(
      InvalidActionError,
    );
  });

  it('ração não pode ser usada em combate', () => {
    let state = start();
    ({ state } = choose(state, 'esqueleto'));
    expect(allActions(state).some((a) => a.id === 'item:use:racao')).toBe(false);
    expect(() => step(state, { type: 'useItem', itemId: 'racao' }, lookup)).toThrow(
      InvalidActionError,
    );
  });

  it('largar tira uma unidade; o inventário mostra as ações', () => {
    const state = start();
    const view = inventoryView(state);
    const racao = view.entries.find((e) => e.item.id === 'racao');
    expect(racao?.qty).toBe(2);
    expect(racao?.actions.map((a) => a.id)).toEqual(['item:use:racao', 'item:drop:racao']);
    const espada = view.entries.find((e) => e.item.id === 'espada-longa');
    expect(espada?.actions.map((a) => a.id)).toEqual([
      'item:unequip:melee',
      'item:drop:espada-longa',
    ]);
    const r = step(state, { type: 'drop', itemId: 'racao' }, lookup);
    expect(itemCount(r.state.character, 'racao')).toBe(1);
  });

  it('condição hasItem e efeito removeItem', () => {
    const state = start();
    expect(allActions(state, lookup).some((a) => a.id === 'porta')).toBe(false);
    state.character.inventory.push({ itemId: 'maca', qty: 1 });
    expect(allActions(state, lookup).some((a) => a.id === 'porta')).toBe(true);
    const r = choose(state, 'porta');
    expect(itemCount(r.state.character, 'maca')).toBe(0);
    expect(r.events).toContainEqual({ type: 'item', change: 'lose', item: 'a maça' });
  });
});

describe('loot', () => {
  it('rola por peso: com muitas rolagens, todas as entradas aparecem', () => {
    const table = getLootTable('nd-2')!;
    const rng = new Rng(createRngState('loot'));
    const loot: Loot = { gold: 0, items: new Map() };
    for (let i = 0; i < 500; i++) rollTable(table, rng, loot);
    expect(loot.gold).toBeGreaterThan(0);
    for (const entry of table.entries) {
      for (const { itemId } of entry.items ?? []) expect(loot.items.has(itemId)).toBe(true);
    }
  });

  it('rollLoot entrega ouro e itens', () => {
    const r = choose(start(), 'tesouro');
    expect(r.state.gold).toBeGreaterThan(0);
    expect(r.events.some((e) => e.type === 'item' && e.change === 'gain')).toBe(true);
  });

  /** Luta até o fim atacando sempre. */
  function fight(state: GameState): { state: GameState; events: GameEvent[] } {
    const events: GameEvent[] = [];
    while (state.combat) {
      const attack = combatActions(state).find((a) => a.id.startsWith('attack-melee'))!;
      const r = step(state, attack.action, lookup);
      state = r.state;
      events.push(...r.events);
    }
    return { state, events };
  }

  it('monstros com tesouro são revistados ao fim do combate; animais não', () => {
    const hero = () => testHero({ hp: 999 });
    const skeleton = fight(choose(start(hero(), 'a'), 'esqueleto').state);
    expect(skeleton.events.some((e) => e.type === 'narration' && /revista/.test(e.text))).toBe(
      true,
    );
    const rats = fight(choose(start(hero(), 'a'), 'ratos').state);
    expect(rats.events.some((e) => e.type === 'narration' && /revista/.test(e.text))).toBe(false);
  });
});
