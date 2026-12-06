import type { Weapon } from '../combat/types';
import type { Effect } from '../scenes/types';

export const ITEM_CATEGORIES = [
  'arma',
  'armadura',
  'escudo',
  'consumivel',
  'material',
  'tesouro',
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const ITEM_CATEGORY_NAMES: Record<ItemCategory, string> = {
  arma: 'Armas',
  armadura: 'Armaduras',
  escudo: 'Escudos',
  consumivel: 'Consumíveis',
  material: 'Materiais',
  tesouro: 'Tesouros',
};

/** O que uma classe sabe usar. Sem a proficiência, o item não pode ser equipado. */
export type Proficiency = 'simples' | 'marcial' | 'leve' | 'pesada' | 'escudo';

export const PROFICIENCY_NAMES: Record<Proficiency, string> = {
  simples: 'armas simples',
  marcial: 'armas marciais',
  leve: 'armaduras leves',
  pesada: 'armaduras pesadas',
  escudo: 'escudos',
};

interface ItemBase {
  id: string;
  name: string;
  article: 'o' | 'a';
  /** Plural com quantidade: "poções de cura" (vira "2 poções de cura"). */
  plural?: string;
  description: string;
  /** Preço em peças de ouro (para a loja, na fase 8). */
  price: number;
  /** Espaços que ocupa no inventário. */
  slots: number;
}

export interface WeaponItem extends ItemBase, Omit<Weapon, 'id' | 'name' | 'article'> {
  category: 'arma';
  proficiency: 'simples' | 'marcial';
  /** Arma de duas mãos: não combina com escudo. */
  twoHanded?: boolean;
}

export interface ArmorItem extends ItemBase {
  category: 'armadura';
  defense: number;
  /** Armadura pesada: a Destreza não soma na Defesa. */
  heavy: boolean;
  /** Penalidade em Acrobacia, Furtividade e Ladinagem. */
  penalty: number;
}

export interface ShieldItem extends ItemBase {
  category: 'escudo';
  defense: number;
  penalty: number;
}

export interface ConsumableItem extends ItemBase {
  category: 'consumivel';
  /** Verbo da ação: "Beber", "Aplicar". */
  verb: string;
  /** Resumo do efeito para a UI: "cura 2d4+2 PV". */
  summary: string;
  effects: Effect[];
  /** Pode ser usado em combate (gasta o turno)? */
  combat: boolean;
}

export interface MaterialItem extends ItemBase {
  category: 'material';
}

export interface TreasureItem extends ItemBase {
  category: 'tesouro';
}

export type Item =
  WeaponItem | ArmorItem | ShieldItem | ConsumableItem | MaterialItem | TreasureItem;

export interface ItemStack {
  itemId: string;
  qty: number;
}

export const EQUIPMENT_SLOTS = ['melee', 'ranged', 'armor', 'shield'] as const;
export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number];

export const EQUIPMENT_SLOT_NAMES: Record<EquipmentSlot, string> = {
  melee: 'Corpo a corpo',
  ranged: 'À distância',
  armor: 'Armadura',
  shield: 'Escudo',
};

/** Ids dos itens equipados (que também estão no inventário). */
export type Equipment = Record<EquipmentSlot, string | null>;

/** Item do kit inicial de uma classe. */
export interface StartingItem {
  itemId: string;
  qty?: number;
  equip?: boolean;
}
