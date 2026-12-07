import { describe, expect, it } from 'vitest';
import type { CharacterBuild } from '../character/derive';
import { skillCheck } from './checks';
import { Rng, createRngState } from './rng';

const hero: CharacterBuild = {
  raceId: 'anao',
  classId: 'guerreiro',
  level: 1,
  baseAttributes: { for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 },
  raceAttributeChoices: [],
  trainedSkills: ['luta'],
  powers: [],
  equipment: { melee: null, ranged: null, armor: null, shield: null },
};

describe('skillCheck', () => {
  it('soma d20 e bônus da perícia', () => {
    const r = skillCheck(hero, 'luta', new Rng(createRngState(1)));
    expect(r.bonus).toBe(5); // For 3 + treino 2
    expect(r.total).toBe(r.natural + 5);
    expect(r.dc).toBeNull();
    expect(r.success).toBeNull();
  });

  it('compara com a CD', () => {
    const rng = new Rng(createRngState(9));
    for (let i = 0; i < 100; i++) {
      const r = skillCheck(hero, 'luta', rng, 15);
      expect(r.success).toBe(r.total >= 15);
    }
  });

  it('é determinístico para a mesma seed', () => {
    const a = skillCheck(hero, 'percepcao', new Rng(createRngState(3)), 10);
    const b = skillCheck(hero, 'percepcao', new Rng(createRngState(3)), 10);
    expect(a).toEqual(b);
  });
});
