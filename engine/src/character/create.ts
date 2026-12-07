import { getClass } from '../content/classes';
import { getRace } from '../content/races';
import { emptyAttributes, isAttributeId } from './attributes';
import type { AttributeId, Attributes } from './attributes';
import { startingGear } from '../items/inventory';
import { extraSkillCount, maxHp, maxMp, requireClass } from './derive';
import { validatePointBuy } from './pointBuy';
import { SKILLS, isSkillId, type SkillId } from './skills';
import type { Character } from './types';

/** Escolhas feitas na tela de criação, ainda não validadas. */
export interface CharacterDraft {
  name: string;
  raceId: string;
  classId: string;
  baseAttributes: Attributes;
  raceAttributeChoices: AttributeId[];
  classSkillChoices: SkillId[];
  extraSkillChoices: SkillId[];
}

export type DraftStep = 'name' | 'race' | 'class' | 'attributes' | 'skills';
export type DraftErrors = Partial<Record<DraftStep, string[]>>;

export const NAME_MAX_LENGTH = 30;

export function emptyDraft(): CharacterDraft {
  return {
    name: '',
    raceId: '',
    classId: '',
    baseAttributes: emptyAttributes(),
    raceAttributeChoices: [],
    classSkillChoices: [],
    extraSkillChoices: [],
  };
}

const hasDuplicates = (items: readonly string[]) => new Set(items).size !== items.length;

export function validateDraft(draft: CharacterDraft): DraftErrors {
  const errors: DraftErrors = {};
  const add = (step: DraftStep, message: string) => (errors[step] ??= []).push(message);

  const name = draft.name.trim();
  if (name === '') add('name', 'Dê um nome ao herói.');
  if (name.length > NAME_MAX_LENGTH) add('name', `Use no máximo ${NAME_MAX_LENGTH} caracteres.`);

  const race = getRace(draft.raceId);
  if (!race) {
    add('race', 'Escolha uma raça.');
  } else {
    const free = race.freeAttributeBonus;
    const choices = draft.raceAttributeChoices;
    if (!free) {
      if (choices.length > 0) add('race', `${race.name} não escolhe atributos.`);
    } else {
      if (choices.length !== free.count || hasDuplicates(choices)) {
        add('race', `Escolha ${free.count} atributos diferentes para receber +${free.amount}.`);
      }
      if (choices.some((id) => !isAttributeId(id))) add('race', 'Atributo inválido.');
    }
  }

  const cls = getClass(draft.classId);
  if (!cls) add('class', 'Escolha uma classe.');

  for (const message of validatePointBuy(draft.baseAttributes)) add('attributes', message);

  if (race && cls) {
    const { count, options } = cls.skills.choose;
    const picks = draft.classSkillChoices;
    if (picks.length !== count || hasDuplicates(picks)) {
      add('skills', `Escolha ${count} perícias da classe ${cls.name}.`);
    }
    if (picks.some((id) => !options.includes(id))) {
      add('skills', `Há perícias que não pertencem à lista do ${cls.name}.`);
    }

    const extraCount = extraSkillCount(race);
    const extras = draft.extraSkillChoices;
    if (extras.length !== extraCount || hasDuplicates(extras)) {
      add(
        'skills',
        extraCount === 0
          ? `${race.name} não recebe perícias extras.`
          : `Escolha ${extraCount} perícia(s) extra(s) de ${race.name}.`,
      );
    }
    const taken = new Set<string>([...cls.skills.fixed, ...picks]);
    if (extras.some((id) => !isSkillId(id) || taken.has(id))) {
      add('skills', 'A perícia extra precisa ser uma perícia que você ainda não tem.');
    }
  }

  return errors;
}

export function isDraftValid(draft: CharacterDraft): boolean {
  return Object.keys(validateDraft(draft)).length === 0;
}

/** Perícias treinadas resultantes: fixas da classe + escolhidas + extras. */
export function draftTrainedSkills(draft: CharacterDraft): SkillId[] {
  const cls = getClass(draft.classId);
  const all = [
    ...(cls?.skills.fixed ?? []),
    ...draft.classSkillChoices,
    ...draft.extraSkillChoices,
  ];
  return [...new Set(all)]
    .filter(isSkillId)
    .sort((a, b) => SKILLS[a].name.localeCompare(SKILLS[b].name));
}

function buildCharacter(draft: CharacterDraft): Character {
  const build = {
    raceId: draft.raceId,
    classId: draft.classId,
    level: 1,
    baseAttributes: { ...draft.baseAttributes },
    raceAttributeChoices: [...draft.raceAttributeChoices],
    trainedSkills: draftTrainedSkills(draft),
    powers: [],
    ...startingGear(requireClass(draft.classId)),
  };
  return { name: draft.name.trim(), ...build, hp: maxHp(build), mp: maxMp(build) };
}

/**
 * Personagem provisório para a pré-visualização da ficha durante a criação.
 * Só exige raça e classe; o resto pode estar incompleto.
 */
export function previewCharacter(draft: CharacterDraft): Character | null {
  if (!getRace(draft.raceId) || !getClass(draft.classId)) return null;
  const draftForPreview = {
    ...draft,
    raceAttributeChoices: draft.raceAttributeChoices.filter(isAttributeId),
  };
  return buildCharacter(draftForPreview);
}

export type CreateResult = { ok: true; character: Character } | { ok: false; errors: DraftErrors };

export function createCharacter(draft: CharacterDraft): CreateResult {
  const errors = validateDraft(draft);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, character: buildCharacter(draft) };
}
