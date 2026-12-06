import type { Weapon } from '../combat/types';

/**
 * Armas iniciais das classes. Na fase 5 elas viram itens de inventário.
 */
export const WEAPONS: readonly Weapon[] = [
  {
    id: 'espada-longa',
    name: 'espada longa',
    article: 'a',
    kind: 'melee',
    damage: '1d8',
    damageType: 'corte',
    attackAttribute: 'for',
    damageAttribute: 'for',
    critRange: 19,
    critMultiplier: 2,
  },
  {
    id: 'espada-curta',
    name: 'espada curta',
    article: 'a',
    kind: 'melee',
    damage: '1d6',
    damageType: 'perfuracao',
    // Arma leve: o ataque usa Destreza.
    attackAttribute: 'des',
    damageAttribute: 'for',
    critRange: 19,
    critMultiplier: 2,
  },
  {
    id: 'bordao',
    name: 'bordão',
    article: 'o',
    kind: 'melee',
    damage: '1d6',
    damageType: 'impacto',
    attackAttribute: 'for',
    damageAttribute: 'for',
    critRange: 20,
    critMultiplier: 2,
  },
  {
    id: 'azagaia',
    name: 'azagaia',
    article: 'a',
    kind: 'ranged',
    damage: '1d6',
    damageType: 'perfuracao',
    attackAttribute: 'des',
    // Arma de arremesso: soma Força ao dano.
    damageAttribute: 'for',
    critRange: 20,
    critMultiplier: 2,
  },
  {
    id: 'arco-curto',
    name: 'arco curto',
    article: 'o',
    kind: 'ranged',
    damage: '1d6',
    damageType: 'perfuracao',
    attackAttribute: 'des',
    damageAttribute: null,
    critRange: 20,
    critMultiplier: 3,
  },
  {
    id: 'besta-leve',
    name: 'besta leve',
    article: 'a',
    kind: 'ranged',
    damage: '1d8',
    damageType: 'perfuracao',
    attackAttribute: 'des',
    damageAttribute: null,
    critRange: 19,
    critMultiplier: 2,
  },
];

export function getWeapon(id: string): Weapon | undefined {
  return WEAPONS.find((w) => w.id === id);
}
