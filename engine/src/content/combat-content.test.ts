import { describe, expect, it } from 'vitest';
import { SKILL_IDS } from '../character/skills';
import { DAMAGE_TYPES } from '../combat/types';
import { parseDice } from '../core/dice';
import { CLASSES } from './classes';
import { MONSTERS } from './monsters';
import { WEAPONS, getWeapon } from './weapons';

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

describe('conteúdo: armas', () => {
  it('têm IDs únicos e dados válidos', () => {
    expect(duplicates(WEAPONS.map((w) => w.id))).toEqual([]);
    for (const w of WEAPONS) {
      expect(() => parseDice(w.damage)).not.toThrow();
      expect(w.critRange).toBeGreaterThanOrEqual(2);
      expect(w.critRange).toBeLessThanOrEqual(20);
      expect(w.critMultiplier).toBeGreaterThanOrEqual(2);
    }
  });

  it.each(CLASSES)('armas iniciais de $name existem e são do tipo certo', (cls) => {
    expect(getWeapon(cls.startingWeapons.melee)?.kind).toBe('melee');
    expect(getWeapon(cls.startingWeapons.ranged)?.kind).toBe('ranged');
  });
});
