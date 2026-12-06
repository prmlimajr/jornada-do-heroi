import { describe, expect, it } from 'vitest';
import { SKILL_IDS } from '../character/skills';
import { DAMAGE_TYPES } from '../combat/types';
import { parseDice } from '../core/dice';
import { CLASSES } from './classes';
import { MONSTERS } from './monsters';
import { slotFor, missingProficiency } from '../items/inventory';
import { validateScenes } from '../scenes/validate';
import { ITEMS, getItem, isConsumable, isWeapon } from './items';
import { LOOT_BY_ND, LOOT_TABLES, getLootTable } from './tables/loot';

const duplicates = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);

describe('conteúdo: monstros', () => {
  it('têm IDs únicos', () => {
    expect(duplicates(MONSTERS.map((m) => m.id))).toEqual([]);
  });

  it.each(MONSTERS)('$name é coerente', (m) => {
    expect(m.hp).toBeGreaterThan(0);
    expect(m.defense).toBeGreaterThanOrEqual(5);
    expect(m.xp).toBeGreaterThan(0);
    expect(m.attacks.length).toBeGreaterThan(0);
    expect(m.description.length).toBeGreaterThan(20);
    expect(SKILL_IDS).toContain(m.knowledge.skill);
    for (const a of m.attacks) {
      expect(() => parseDice(a.damage)).not.toThrow();
      expect(DAMAGE_TYPES).toContain(a.damageType);
    }
    for (const t of [...Object.keys(m.resistances ?? {}), ...(m.weaknesses ?? [])]) {
      expect(DAMAGE_TYPES).toContain(t);
    }
  });
});

describe('conteúdo: itens', () => {
  it('têm IDs únicos', () => {
    expect(duplicates(ITEMS.map((i) => i.id))).toEqual([]);
  });

  it.each(ITEMS)('$name é coerente', (item) => {
    expect(item.price).toBeGreaterThanOrEqual(0);
    expect(item.slots).toBeGreaterThanOrEqual(0);
    expect(item.description.length).toBeGreaterThan(20);
    if (isWeapon(item)) {
      expect(() => parseDice(item.damage)).not.toThrow();
      expect(DAMAGE_TYPES).toContain(item.damageType);
      expect(item.critRange).toBeGreaterThanOrEqual(2);
      expect(item.critRange).toBeLessThanOrEqual(20);
      expect(item.critMultiplier).toBeGreaterThanOrEqual(2);
    }
    if (isConsumable(item)) {
      // Os efeitos dos consumíveis passam pelo mesmo validador das cenas.
      const scene = {
        id: 'teste',
        text: 'x',
        onEnter: [...item.effects, { type: 'endAdventure' as const, result: 'victory' as const }],
        choices: [],
      };
      expect(validateScenes([scene], 'teste')).toEqual([]);
    }
  });
});

describe('conteúdo: kits iniciais', () => {
  it.each(CLASSES)('kit de $name existe, a classe sabe usar e equipa uma arma de cada', (cls) => {
    for (const entry of cls.startingItems) {
      const item = getItem(entry.itemId);
      expect(item, entry.itemId).toBeDefined();
      if (entry.equip) {
        expect(slotFor(item!)).not.toBeNull();
        expect(missingProficiency(cls, item!)).toBeNull();
      }
    }
    const equipped = cls.startingItems.filter((e) => e.equip).map((e) => getItem(e.itemId)!);
    expect(equipped.filter((i) => slotFor(i) === 'melee')).toHaveLength(1);
    expect(equipped.filter((i) => slotFor(i) === 'ranged')).toHaveLength(1);
  });
});

describe('conteúdo: loot', () => {
  it('tabelas usam itens e dados válidos', () => {
    expect(duplicates(LOOT_TABLES.map((t) => t.id))).toEqual([]);
    for (const table of LOOT_TABLES) {
      for (const entry of table.entries) {
        expect(entry.weight).toBeGreaterThan(0);
        if (entry.gold) expect(() => parseDice(entry.gold!)).not.toThrow();
        for (const { itemId } of entry.items ?? []) expect(getItem(itemId), itemId).toBeDefined();
      }
    }
  });

  it('toda faixa de ND aponta para uma tabela, e todo monstro tem uma faixa', () => {
    for (const band of LOOT_BY_ND) expect(getLootTable(band.table)).toBeDefined();
    const top = Math.max(...LOOT_BY_ND.map((b) => b.maxNd));
    for (const m of MONSTERS) expect(m.nd).toBeLessThanOrEqual(top);
  });
});
