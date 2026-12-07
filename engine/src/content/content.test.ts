import { describe, expect, it } from 'vitest';
import { getPower } from './powers';
import { ATTRIBUTES } from '../character/attributes';
import { SKILL_IDS } from '../character/skills';
import { CLASSES } from './classes';
import { RACES } from './races';

/** Validador de conteúdo: roda em todo `npm test`. */

const duplicates = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);

describe('conteúdo: raças', () => {
  it('têm IDs únicos', () => {
    expect(duplicates(RACES.map((r) => r.id))).toEqual([]);
  });

  it.each(RACES)('$name é coerente', (race) => {
    expect(race.name.trim()).not.toBe('');
    expect(race.description.length).toBeGreaterThan(20);
    for (const key of Object.keys(race.attributeBonus)) {
      expect(ATTRIBUTES).toContain(key);
    }
    if (race.freeAttributeBonus) {
      expect(race.freeAttributeBonus.count).toBeGreaterThan(0);
      expect(race.freeAttributeBonus.count).toBeLessThanOrEqual(ATTRIBUTES.length);
    }
    expect(duplicates(race.traits.map((t) => t.id))).toEqual([]);
  });
});

describe('conteúdo: classes', () => {
  it('têm IDs únicos', () => {
    expect(duplicates(CLASSES.map((c) => c.id))).toEqual([]);
  });

  it.each(CLASSES)('$name é coerente', (cls) => {
    expect(cls.hp.initial).toBeGreaterThan(0);
    expect(cls.hp.perLevel).toBeGreaterThan(0);
    expect(cls.mpPerLevel).toBeGreaterThan(0);

    const { fixed, choose } = cls.skills;
    for (const id of [...fixed, ...choose.options]) expect(SKILL_IDS).toContain(id);
    expect(duplicates([...fixed, ...choose.options])).toEqual([]);
    expect(choose.count).toBeLessThanOrEqual(choose.options.length);

    expect(cls.features.some((f) => f.level === 1)).toBe(true);
    expect(duplicates(cls.features.map((f) => f.powerId))).toEqual([]);
    for (const f of cls.features) expect(getPower(f.powerId)?.source, f.powerId).toBe(cls.id);
  });
});
