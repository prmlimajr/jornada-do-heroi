import type { DamageType } from '../combat/types';
import type { SkillId } from '../character/skills';
import type { AttributeId } from '../character/attributes';

export interface Spell {
  id: string;
  name: string;
  /** Custo em PM. */
  cost: number;
  /** Dados de dano. */
  damage: string;
  /** Elementos possíveis; o herói escolhe qual usar (troca livre durante o combate). */
  elements: DamageType[];
  attackSkill: SkillId;
  attackAttribute: AttributeId;
}

export const SPELLS: readonly Spell[] = [
  {
    id: 'raio-arcano',
    name: 'raio arcano',
    cost: 1,
    damage: '2d6',
    elements: ['fogo', 'frio', 'eletricidade'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
  },
];

export function getSpell(id: string): Spell | undefined {
  return SPELLS.find((s) => s.id === id);
}
