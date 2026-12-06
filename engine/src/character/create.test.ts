import { describe, expect, it } from 'vitest';
import {
  createCharacter,
  draftTrainedSkills,
  emptyDraft,
  previewCharacter,
  validateDraft,
  type CharacterDraft,
} from './create';

function validDraft(overrides: Partial<CharacterDraft> = {}): CharacterDraft {
  return {
    name: '  Brunhilda  ',
    raceId: 'anao',
    classId: 'guerreiro',
    baseAttributes: { for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 },
    raceAttributeChoices: [],
    classSkillChoices: ['atletismo', 'percepcao'],
    extraSkillChoices: [],
    ...overrides,
  };
}

describe('criação de personagem', () => {
  it('cria um herói nível 1 com PV e PM cheios', () => {
    const result = createCharacter(validDraft());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const c = result.character;
    expect(c.name).toBe('Brunhilda');
    expect(c.level).toBe(1);
    expect(c.hp).toBe(20 + 4 + 3); // classe + Con 4 + Duro como Pedra
    expect(c.mp).toBe(3);
    expect(c.trainedSkills).toEqual(['atletismo', 'fortitude', 'luta', 'percepcao']);
  });

  it('o rascunho vazio acusa erro em todas as etapas', () => {
    const errors = validateDraft(emptyDraft());
    expect(Object.keys(errors).sort()).toEqual(['attributes', 'class', 'name', 'race']);
  });

  it('valida o nome', () => {
    expect(validateDraft(validDraft({ name: '   ' })).name).toBeDefined();
    expect(validateDraft(validDraft({ name: 'x'.repeat(31) })).name).toBeDefined();
  });

  it('humano precisa escolher 3 atributos diferentes e 1 perícia extra', () => {
    const human = validDraft({ raceId: 'humano' });
    const errors = validateDraft(human);
    expect(errors.race).toBeDefined();
    expect(errors.skills).toBeDefined();

    const ok = validDraft({
      raceId: 'humano',
      raceAttributeChoices: ['for', 'con', 'sab'],
      extraSkillChoices: ['intimidacao'],
    });
    expect(validateDraft(ok)).toEqual({});

    const repeated = { ...ok, raceAttributeChoices: ['for', 'for', 'sab'] } as CharacterDraft;
    expect(validateDraft(repeated).race).toBeDefined();
  });

  it('a perícia extra não pode repetir uma que o herói já tem', () => {
    const d = validDraft({
      raceId: 'humano',
      raceAttributeChoices: ['for', 'con', 'sab'],
      extraSkillChoices: ['luta'],
    });
    expect(validateDraft(d).skills).toBeDefined();
  });

  it('raças sem bônus livre não escolhem atributos', () => {
    expect(validateDraft(validDraft({ raceAttributeChoices: ['for'] })).race).toBeDefined();
  });

  it('valida a quantidade e a origem das perícias da classe', () => {
    expect(validateDraft(validDraft({ classSkillChoices: ['atletismo'] })).skills).toBeDefined();
    expect(
      validateDraft(validDraft({ classSkillChoices: ['atletismo', 'misticismo'] })).skills,
    ).toBeDefined();
  });

  it('valida a compra de pontos', () => {
    const d = validDraft({ baseAttributes: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 } });
    expect(validateDraft(d).attributes).toBeDefined();
  });

  it('não cria personagem inválido', () => {
    const result = createCharacter(emptyDraft());
    expect(result.ok).toBe(false);
  });

  it('pré-visualiza assim que raça e classe existem', () => {
    expect(previewCharacter(emptyDraft())).toBeNull();
    const preview = previewCharacter({ ...emptyDraft(), raceId: 'elfo', classId: 'ladino' });
    expect(preview?.trainedSkills).toEqual(['ladinagem', 'reflexos']);
  });

  it('lista as perícias treinadas sem repetição', () => {
    expect(draftTrainedSkills(validDraft({ classSkillChoices: ['luta', 'luta'] }))).toEqual([
      'fortitude',
      'luta',
    ]);
  });
});
