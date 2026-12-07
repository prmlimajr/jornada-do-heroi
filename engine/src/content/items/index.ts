import type { ArmorItem, ConsumableItem, Item, ShieldItem, WeaponItem } from '../../items/types';
import { ARMADURAS, ESCUDOS } from './armaduras';
import { ARMAS } from './armas';
import { CONSUMIVEIS } from './consumiveis';
import { ARMADURAS_MAGICAS, ARMAS_MAGICAS, CAJADO, ESCUDOS_MAGICOS } from './magicos';
import { MATERIAIS, TESOUROS } from './outros';

/** Todos os itens do jogo. Item novo: adicione no arquivo da categoria. */
export const ITEMS: readonly Item[] = [
  ...ARMAS,
  CAJADO,
  ...ARMAS_MAGICAS,
  ...ARMADURAS,
  ...ARMADURAS_MAGICAS,
  ...ESCUDOS,
  ...ESCUDOS_MAGICOS,
  ...CONSUMIVEIS,
  ...MATERIAIS,
  ...TESOUROS,
];

const byId = new Map(ITEMS.map((item) => [item.id, item]));

export function getItem(id: string): Item | undefined {
  return byId.get(id);
}

export function requireItem(id: string): Item {
  const item = byId.get(id);
  if (!item) throw new Error(`Item desconhecido: ${id}`);
  return item;
}

export const isWeapon = (item: Item): item is WeaponItem => item.category === 'arma';
export const isArmor = (item: Item): item is ArmorItem => item.category === 'armadura';
export const isShield = (item: Item): item is ShieldItem => item.category === 'escudo';
export const isConsumable = (item: Item): item is ConsumableItem => item.category === 'consumivel';
