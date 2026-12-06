import { getClass } from '../content/classes';
import { getRace } from '../content/races';
import { addAttributes, type Attributes } from './attributes';
import { SKILLS, SKILL_IDS, TRAINED_BONUS, type SkillId } from './skills';
import type { Character, CharacterClass, DerivedStats, Race, TraitEffect } from './types';

/** O mínimo de um personagem necessário para calcular os derivados. */
export type CharacterBuild = Pick<
  Character,
  'raceId' | 'classId' | 'level' | 'baseAttributes' | 'raceAttributeChoices' | 'trainedSkills'
>;

export function requireRace(id: string): Race {
  const race = getRace(id);
  if (!race) throw new Error(`Raça desconhecida: ${id}`);
  return race;
}

export function requireClass(id: string): CharacterClass {
  const cls = getClass(id);
  if (!cls) throw new Error(`Classe desconhecida: ${id}`);
  return cls;
}

function raceEffects<T extends TraitEffect['type']>(
  race: Race,
  type: T,
): Extract<TraitEffect, { type: T }>[] {
  return race.traits
    .flatMap((trait) => trait.effects)
    .filter((e): e is Extract<TraitEffect, { type: T }> => e.type === type);
}

export function finalAttributes(c: CharacterBuild): Attributes {
  const race = requireRace(c.raceId);
  const attributes = addAttributes(c.baseAttributes, race.attributeBonus);
  if (race.freeAttributeBonus) {
    for (const id of c.raceAttributeChoices) attributes[id] += race.freeAttributeBonus.amount;
  }
  return attributes;
}

/**
 * PV = PV inicial da classe + Con no 1º nível; depois, PV por nível + Con a cada nível
 * (mínimo de 1 por nível). Traços raciais somam por cima.
 */
export function maxHp(c: CharacterBuild, attributes = finalAttributes(c)): number {
  const cls = requireClass(c.classId);
  const con = attributes.con;
  let hp = cls.hp.initial + con;
  for (let level = 2; level <= c.level; level++) hp += Math.max(1, cls.hp.perLevel + con);
  for (const e of raceEffects(requireRace(c.raceId), 'maxHp')) {
    hp += e.first + e.perLevel * (c.level - 1);
  }
  return Math.max(1, hp);
}

/** PM = PM da classe por nível (+ traços raciais). */
export function maxMp(c: CharacterBuild): number {
  const cls = requireClass(c.classId);
  let mp = cls.mpPerLevel * c.level;
  for (const e of raceEffects(requireRace(c.raceId), 'maxMp')) mp += e.perLevel * c.level;
  return mp;
}

/** Defesa = 10 + Des + armadura (por enquanto, a armadura inicial da classe). */
export function defense(c: CharacterBuild, attributes = finalAttributes(c)): number {
  return 10 + attributes.des + (requireClass(c.classId).startingArmor?.defense ?? 0);
}

/** Bônus de perícia = ½ nível + atributo + 2 se treinada. */
export function skillBonus(
  c: CharacterBuild,
  skill: SkillId,
  attributes = finalAttributes(c),
): number {
  const trained = c.trainedSkills.includes(skill) ? TRAINED_BONUS : 0;
  return Math.floor(c.level / 2) + attributes[SKILLS[skill].attribute] + trained;
}

export function deriveStats(c: CharacterBuild): DerivedStats {
  const attributes = finalAttributes(c);
  const skills = {} as Record<SkillId, number>;
  for (const id of SKILL_IDS) skills[id] = skillBonus(c, id, attributes);
  return {
    attributes,
    maxHp: maxHp(c, attributes),
    maxMp: maxMp(c),
    defense: defense(c, attributes),
    skills,
  };
}

/** Quantas perícias extras de livre escolha a raça concede. */
export function extraSkillCount(race: Race): number {
  return raceEffects(race, 'extraTrainedSkills').reduce((sum, e) => sum + e.count, 0);
}
