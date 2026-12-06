import type { AttributeId, Attributes } from './attributes';
import type { SkillId } from './skills';
import type { Equipment, ItemStack, Proficiency, StartingItem } from '../items/types';

/** Efeitos mecânicos de traços raciais. Novos tipos entram aqui e em derive.ts. */
export type TraitEffect =
  /** PV extra: `first` no 1º nível e `perLevel` a cada nível seguinte. */
  | { type: 'maxHp'; first: number; perLevel: number }
  /** PM extra por nível. */
  | { type: 'maxMp'; perLevel: number }
  /** Perícias treinadas extras, de livre escolha. */
  | { type: 'extraTrainedSkills'; count: number };

export interface Trait {
  id: string;
  name: string;
  description: string;
  effects: TraitEffect[];
}

export interface Race {
  id: string;
  name: string;
  description: string;
  /** Bônus/penalidades fixos de atributo. */
  attributeBonus: Partial<Attributes>;
  /** Bônus que o jogador distribui (ex.: +1 em três atributos diferentes). */
  freeAttributeBonus?: { count: number; amount: number };
  traits: Trait[];
}

export interface ClassFeature {
  level: number;
  id: string;
  name: string;
  description: string;
}

export interface CharacterClass {
  id: string;
  name: string;
  description: string;
  /** Atributo principal, usado como sugestão na criação. */
  keyAttribute: AttributeId;
  hp: { initial: number; perLevel: number };
  /** Armas e armaduras que a classe sabe usar. */
  proficiencies: Proficiency[];
  /** Kit inicial (ids de content/items); `equip` já vem equipado. */
  startingItems: StartingItem[];
  /** Magias conhecidas desde o nível 1 (ids de content/spells). */
  spells?: string[];
  mpPerLevel: number;
  skills: {
    fixed: SkillId[];
    choose: { count: number; options: SkillId[] };
  };
  features: ClassFeature[];
}

export interface Character {
  name: string;
  raceId: string;
  classId: string;
  level: number;
  /** Atributos da compra de pontos (e aumentos futuros), sem bônus racial. */
  baseAttributes: Attributes;
  /** Atributos escolhidos para o bônus racial livre (ex.: humano). */
  raceAttributeChoices: AttributeId[];
  trainedSkills: SkillId[];
  hp: number;
  mp: number;
  inventory: ItemStack[];
  equipment: Equipment;
}

export interface DerivedStats {
  attributes: Attributes;
  maxHp: number;
  maxMp: number;
  defense: number;
  skills: Record<SkillId, number>;
}
