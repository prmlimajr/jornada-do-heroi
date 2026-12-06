import { isConsumable, requireItem } from '../content/items';
import type { ActionView } from '../combat/actions';
import type { GameState } from '../game/state';
import { carryCapacity, cannotEquip, equippedIn, itemLabel, slotFor, usedSlots } from './inventory';
import { EQUIPMENT_SLOTS, EQUIPMENT_SLOT_NAMES, type EquipmentSlot, type Item } from './types';

export interface InventoryEntry {
  item: Item;
  qty: number;
  /** Espaços de equipamento em que está. */
  equipped: EquipmentSlot[];
  actions: ActionView[];
}

export interface InventoryView {
  used: number;
  capacity: number;
  equipment: { slot: EquipmentSlot; name: string; item: Item | null }[];
  entries: InventoryEntry[];
}

/** Ação de usar um consumível (também oferecida no combate). */
export function useItemView(state: GameState, item: Item): ActionView | null {
  if (!isConsumable(item)) return null;
  if (state.combat && !item.combat) return null;
  return {
    id: `item:use:${item.id}`,
    label: `${item.verb} ${itemLabel(item)}`,
    detail: state.combat ? `${item.summary} · turno inteiro` : item.summary,
    locked: false,
    action: { type: 'useItem', itemId: item.id },
  };
}

/** Consumíveis que podem ser usados agora, um por tipo. */
export function useItemViews(state: GameState): ActionView[] {
  return state.character.inventory
    .map((s) => useItemView(state, requireItem(s.itemId)))
    .filter((v): v is ActionView => v !== null);
}

function entryActions(state: GameState, item: Item, equipped: EquipmentSlot[]): ActionView[] {
  const use = useItemView(state, item);
  // Em combate, só dá para usar consumíveis.
  if (state.combat) return use ? [use] : [];
  const views: ActionView[] = [];
  if (use) views.push(use);
  const slot = slotFor(item);
  if (slot && equipped.length > 0) {
    for (const s of equipped) {
      views.push({
        id: `item:unequip:${s}`,
        label: `Guardar ${itemLabel(item)}`,
        detail: null,
        locked: false,
        action: { type: 'unequip', slot: s },
      });
    }
  } else if (slot) {
    const reason = cannotEquip(state.character, item.id);
    views.push({
      id: `item:equip:${item.id}`,
      label: `Equipar ${itemLabel(item)}`,
      detail: reason,
      locked: reason !== null,
      action: { type: 'equip', itemId: item.id },
    });
  }
  views.push({
    id: `item:drop:${item.id}`,
    label: `Largar ${itemLabel(item)}`,
    detail: null,
    locked: false,
    action: { type: 'drop', itemId: item.id },
  });
  return views;
}

/** Tudo o que a UI precisa para mostrar o inventário. */
export function inventoryView(state: GameState): InventoryView {
  const hero = state.character;
  const playing = state.status === 'playing';
  return {
    used: usedSlots(hero),
    capacity: carryCapacity(hero),
    equipment: EQUIPMENT_SLOTS.map((slot) => {
      const id = hero.equipment[slot];
      return { slot, name: EQUIPMENT_SLOT_NAMES[slot], item: id ? requireItem(id) : null };
    }),
    entries: hero.inventory.map((stack) => {
      const item = requireItem(stack.itemId);
      const equipped = equippedIn(hero, item.id);
      return {
        item,
        qty: stack.qty,
        equipped,
        actions: playing ? entryActions(state, item, equipped) : [],
      };
    }),
  };
}

/** Todas as ações de item válidas agora. */
export function inventoryActions(state: GameState): ActionView[] {
  return inventoryView(state).entries.flatMap((e) => e.actions);
}
