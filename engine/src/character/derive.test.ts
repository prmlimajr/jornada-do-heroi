import { describe, expect, it } from 'vitest';
import { getClass } from '../content/classes';
import { startingGear } from '../items/inventory';
import { deriveStats, maxHp, maxMp, type CharacterBuild } from './derive';

const base = { for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 };

function build(overrides: Partial<CharacterBuild>): CharacterBuild {
  return {
    raceId: 'anao',
    classId: 'guerreiro',
    level: 1,
    baseAttributes: base,
    raceAttributeChoices: [],
    trainedSkills: [],
    powers: [],
    equipment: startingGear(getClass(overrides.classId ?? 'guerreiro') ?? getClass('guerreiro')!)
      .equipment,
    ...overrides,
  };
}

describe('derivados', () => {
  describe('humano guerreiro (+1 em For, Con e Sab)', () => {
    const c = build({
      raceId: 'humano',
      raceAttributeChoices: ['for', 'con', 'sab'],
      trainedSkills: ['luta', 'fortitude'],
    });

    it('aplica o bônus racial livre', () => {
      expect(deriveStats(c).attributes).toEqual({
        for: 4,
        des: 2,
        con: 3,
        int: -1,
        sab: 2,
        car: 2,
      });
    });

    it('calcula PV, PM e Defesa no nível 1', () => {
      const s = deriveStats(c);
      expect(s.maxHp).toBe(23); // 20 + Con 3
      expect(s.maxMp).toBe(3);
      expect(s.defense).toBe(16); // 10 + Des 2 + camisão de cota 4
    });

    it('calcula perícias treinadas e não treinadas', () => {
      const s = deriveStats(c);
      expect(s.skills.luta).toBe(6); // 0 + For 4 + 2
      expect(s.skills.atletismo).toBe(4); // 0 + For 4
      expect(s.skills.misticismo).toBe(-1);
    });

    it('escala com o nível', () => {
      const s = deriveStats({ ...c, level: 5 });
      expect(s.maxHp).toBe(23 + 4 * (5 + 3));
      expect(s.maxMp).toBe(15);
      expect(s.skills.luta).toBe(2 + 4 + 2);
    });
  });

  it('anão recebe Duro como Pedra', () => {
    // Con 2 + 2 racial = 4
    const c = build({ classId: 'arcanista' });
    expect(maxHp(c)).toBe(8 + 4 + 3);
    expect(maxHp({ ...c, level: 3 })).toBe(15 + 2 * (2 + 4) + 2);
  });

  it('elfo recebe Sangue Mágico e bônus de Des', () => {
    const c = build({ raceId: 'elfo', classId: 'arcanista' });
    const s = deriveStats(c);
    expect(s.attributes.int).toBe(1);
    expect(s.attributes.con).toBe(1);
    expect(s.maxHp).toBe(9);
    expect(s.maxMp).toBe(7);
    expect(s.defense).toBe(13);
    expect(maxMp({ ...c, level: 2 })).toBe(14);
  });

  it('garante ao menos 1 PV por nível com Constituição muito baixa', () => {
    const c = build({ raceId: 'elfo', classId: 'arcanista', baseAttributes: { ...base, con: -1 } });
    // Con -2: nível 1 = 8 - 2; níveis seguintes = max(1, 2 - 2) = 1.
    expect(maxHp(c)).toBe(6);
    expect(maxHp({ ...c, level: 3 })).toBe(8);
  });

  it('falha com raça ou classe desconhecida', () => {
    expect(() => deriveStats(build({ raceId: 'dragao' }))).toThrow(/Raça/);
    expect(() => deriveStats(build({ classId: 'bardo' }))).toThrow(/Classe/);
  });
});
