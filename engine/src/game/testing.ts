import type { Character } from '../character/types';

/** Herói de teste: anão guerreiro, 27 PV. */
export function testHero(overrides: Partial<Character> = {}): Character {
  return {
    name: 'Teste',
    raceId: 'anao',
    classId: 'guerreiro',
    level: 1,
    baseAttributes: { for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 },
    raceAttributeChoices: [],
    trainedSkills: ['luta', 'fortitude', 'atletismo', 'percepcao'],
    hp: 27,
    mp: 3,
    ...overrides,
  };
}
