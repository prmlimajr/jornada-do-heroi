import type { DamageType } from '../combat/types';
import type { SkillId } from '../character/skills';
import type { AttributeId } from '../character/attributes';

export interface Spell {
  id: string;
  name: string;
  /** Artigo indefinido para o log: "um raio arcano", "uma seta infalível". */
  article: 'um' | 'uma';
  /** Custo em PM. */
  cost: number;
  /** Dados de dano. */
  damage: string;
  /** Elementos possíveis; o herói escolhe qual usar (troca livre durante o combate). */
  elements: DamageType[];
  attackSkill: SkillId;
  attackAttribute: AttributeId;
  /** Acerta sempre (sem teste de ataque). */
  autoHit?: boolean;
  /** Atinge todos os inimigos, com um teste de ataque para cada. */
  area?: boolean;
}

export const SPELLS: readonly Spell[] = [
  {
    id: 'raio-arcano',
    name: 'raio arcano',
    article: 'um',
    cost: 1,
    damage: '2d6',
    elements: ['fogo', 'frio', 'eletricidade'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
  },
  {
    id: 'seta-infalivel',
    name: 'seta infalível',
    article: 'uma',
    cost: 1,
    damage: '2d4',
    elements: ['essencia'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
    autoHit: true,
  },
  {
    id: 'explosao-arcana',
    name: 'explosão arcana',
    article: 'uma',
    cost: 3,
    damage: '2d6',
    elements: ['fogo'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
    area: true,
  },
  {
    id: 'relampago',
    name: 'relâmpago',
    article: 'um',
    cost: 3,
    damage: '5d6',
    elements: ['eletricidade'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
  },
  {
    id: 'bola-de-fogo',
    name: 'bola de fogo',
    article: 'uma',
    cost: 6,
    damage: '6d6',
    elements: ['fogo'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
    area: true,
  },
  {
    id: 'lanca-de-gelo',
    name: 'lança de gelo',
    article: 'uma',
    cost: 6,
    damage: '8d8',
    elements: ['frio'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
  },
  {
    id: 'raio-desintegrador',
    name: 'raio desintegrador',
    article: 'um',
    cost: 10,
    damage: '12d8',
    elements: ['essencia'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
  },
  {
    id: 'chuva-de-meteoros',
    name: 'chuva de meteoros',
    article: 'uma',
    cost: 15,
    damage: '12d6',
    elements: ['fogo', 'impacto'],
    attackSkill: 'misticismo',
    attackAttribute: 'int',
    area: true,
  },
];

export function getSpell(id: string): Spell | undefined {
  return SPELLS.find((s) => s.id === id);
}
