import { finalAttributes, requireClass, type CharacterBuild } from '../character/derive';
import type { Character, CharacterClass } from '../character/types';
import { isWeapon, requireItem } from '../content/items';
import type { GameEvent } from '../game/events';
import { powerEffects } from '../powers/powers';
import {
  EQUIPMENT_SLOTS,
  PROFICIENCY_NAMES,
  type Equipment,
  type Proficiency,
  type EquipmentSlot,
  type Item,
  type ItemStack,
} from './types';

/** Espaços base do inventário; cada ponto de Força soma 2 (mínimo de 6 espaços). */
export const BASE_CAPACITY = 10;
export const CAPACITY_PER_STRENGTH = 2;
export const MIN_CAPACITY = 6;

/** Só o que o inventário precisa saber do personagem. */
type Holder = Pick<Character, 'inventory' | 'equipment'>;

export const emptyEquipment = (): Equipment => ({
  melee: null,
  ranged: null,
  armor: null,
  shield: null,
});

/** "a poção de cura", "2 poções de cura". */
export function itemLabel(item: Item, qty = 1): string {
  if (qty === 1) return `${item.article} ${item.name}`;
  return `${qty} ${item.plural ?? `× ${item.name}`}`;
}

export function itemCount(holder: Holder, itemId: string): number {
  return holder.inventory.find((s) => s.itemId === itemId)?.qty ?? 0;
}

/** Espaços ocupados (itens equipados contam). */
export function usedSlots(holder: Holder): number {
  return holder.inventory.reduce((sum, s) => sum + requireItem(s.itemId).slots * s.qty, 0);
}

export function carryCapacity(c: CharacterBuild): number {
  return Math.max(MIN_CAPACITY, BASE_CAPACITY + CAPACITY_PER_STRENGTH * finalAttributes(c).for);
}

/** Onde o item é equipado, ou null se não é equipável. */
export function slotFor(item: Item): EquipmentSlot | null {
  switch (item.category) {
    case 'arma':
      return item.kind;
    case 'armadura':
      return 'armor';
    case 'escudo':
      return 'shield';
    default:
      return null;
  }
}

/** Espaços de equipamento ocupados por este item. */
export function equippedIn(holder: Holder, itemId: string): EquipmentSlot[] {
  return EQUIPMENT_SLOTS.filter((slot) => holder.equipment[slot] === itemId);
}

/** Nome da proficiência que o item exige e a classe (ou um poder, em `extra`) não dá, ou null. */
export function missingProficiency(
  cls: CharacterClass,
  item: Item,
  extra: readonly Proficiency[] = [],
): string | null {
  const needed =
    item.category === 'arma'
      ? item.proficiency
      : item.category === 'armadura'
        ? item.heavy
          ? 'pesada'
          : 'leve'
        : item.category === 'escudo'
          ? 'escudo'
          : null;
  if (!needed || cls.proficiencies.includes(needed) || extra.includes(needed)) return null;
  return PROFICIENCY_NAMES[needed];
}

/**
 * Adiciona até `qty` unidades, respeitando a capacidade. O que não couber fica para trás.
 * Devolve quantas entraram.
 */
export function addItems(c: Character, itemId: string, qty: number, events: GameEvent[]): number {
  const item = requireItem(itemId);
  const free = carryCapacity(c) - usedSlots(c);
  const fits = item.slots === 0 ? qty : Math.max(0, Math.min(qty, Math.floor(free / item.slots)));
  if (fits > 0) {
    const stack = c.inventory.find((s) => s.itemId === itemId);
    if (stack) stack.qty += fits;
    else c.inventory.push({ itemId, qty: fits });
    events.push({ type: 'item', change: 'gain', item: itemLabel(item, fits) });
  }
  if (fits < qty) {
    events.push({ type: 'item', change: 'leftBehind', item: itemLabel(item, qty - fits) });
  }
  return fits;
}

/**
 * Remove até `qty` unidades; desequipa o que deixou de existir. Devolve quantas saíram.
 * `events` é opcional: usar um item narra o uso, não a perda.
 */
export function removeItems(c: Holder, itemId: string, qty: number, events?: GameEvent[]): number {
  const stack = c.inventory.find((s) => s.itemId === itemId);
  if (!stack) return 0;
  const removed = Math.min(qty, stack.qty);
  stack.qty -= removed;
  if (stack.qty === 0) c.inventory = c.inventory.filter((s) => s !== stack);
  const slots = equippedIn(c, itemId);
  for (const slot of slots.slice(stack.qty)) c.equipment[slot] = null;
  if (removed > 0 && events) {
    events.push({ type: 'item', change: 'lose', item: itemLabel(requireItem(itemId), removed) });
  }
  return removed;
}

/** Por que o item não pode ser equipado agora, ou null se pode. */
export function cannotEquip(c: Character, itemId: string): string | null {
  const item = requireItem(itemId);
  const slot = slotFor(item);
  if (!slot) return 'Este item não pode ser equipado.';
  if (itemCount(c, itemId) === 0) return 'Você não tem este item.';
  if (c.equipment[slot] === itemId) return 'Este item já está equipado.';
  const fromPowers = powerEffects(c, 'proficiency').map((e) => e.proficiency);
  const missing = missingProficiency(requireClass(c.classId), item, fromPowers);
  if (missing) return `Você não sabe usar ${missing}.`;
  return null;
}

/** Equipa o item no espaço dele, guardando o que estava lá (e o escudo, se a arma é de duas mãos). */
export function equipItem(c: Character, itemId: string, events: GameEvent[]): void {
  const reason = cannotEquip(c, itemId);
  if (reason) throw new Error(reason);
  const item = requireItem(itemId);
  const slot = slotFor(item)!;
  const conflicts: EquipmentSlot[] = [slot];
  const melee = c.equipment.melee ? requireItem(c.equipment.melee) : null;
  if (slot === 'melee' && isWeapon(item) && item.twoHanded) conflicts.push('shield');
  if (slot === 'shield' && melee && isWeapon(melee) && melee.twoHanded) conflicts.push('melee');
  for (const s of conflicts) unequipSlot(c, s, events);
  c.equipment[slot] = itemId;
  events.push({ type: 'equip', item: itemLabel(item), equipped: true });
}

export function unequipSlot(c: Holder, slot: EquipmentSlot, events: GameEvent[]): void {
  const current = c.equipment[slot];
  if (!current) return;
  c.equipment[slot] = null;
  events.push({ type: 'equip', item: itemLabel(requireItem(current)), equipped: false });
}

/** Inventário e equipamento do kit inicial da classe. */
export function startingGear(cls: CharacterClass): {
  inventory: ItemStack[];
  equipment: Equipment;
} {
  const inventory: ItemStack[] = [];
  const equipment = emptyEquipment();
  for (const entry of cls.startingItems) {
    const item = requireItem(entry.itemId);
    const stack = inventory.find((s) => s.itemId === entry.itemId);
    if (stack) stack.qty += entry.qty ?? 1;
    else inventory.push({ itemId: entry.itemId, qty: entry.qty ?? 1 });
    const slot = slotFor(item);
    if (entry.equip && slot) equipment[slot] = entry.itemId;
  }
  return { inventory, equipment };
}
