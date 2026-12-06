import type { Rng } from '../core/rng';
import { isConsumable, requireItem } from '../content/items';
import type { GameEvent } from '../game/events';
import type { GameState, PlayerAction } from '../game/state';
import { applyEffects } from '../scenes/effects';
import { equipItem, itemCount, itemLabel, removeItems, unequipSlot } from './inventory';

export type ItemAction = Extract<PlayerAction, { type: 'useItem' | 'equip' | 'unequip' | 'drop' }>;

export function isItemAction(action: PlayerAction): action is ItemAction {
  return ['useItem', 'equip', 'unequip', 'drop'].includes(action.type);
}

/** Usa um consumível: gasta uma unidade e aplica os efeitos. */
export function useItem(state: GameState, itemId: string, rng: Rng, events: GameEvent[]): void {
  const item = requireItem(itemId);
  if (!isConsumable(item)) throw new Error('Este item não pode ser usado.');
  if (itemCount(state.character, itemId) === 0) throw new Error('Você não tem este item.');
  if (state.combat && !item.combat) throw new Error('Este item não pode ser usado em combate.');
  removeItems(state.character, itemId, 1);
  events.push({ type: 'item', change: 'use', item: itemLabel(item) });
  applyEffects(item.effects, state, rng, events);
}

/** Ações de item fora de combate. Lança Error se a ação não vale. */
export function itemAction(
  action: ItemAction,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): void {
  const hero = state.character;
  switch (action.type) {
    case 'useItem':
      useItem(state, action.itemId, rng, events);
      return;
    case 'equip':
      equipItem(hero, action.itemId, events);
      return;
    case 'unequip':
      if (!hero.equipment[action.slot]) throw new Error('Nada equipado aí.');
      unequipSlot(hero, action.slot, events);
      return;
    case 'drop': {
      if (itemCount(hero, action.itemId) === 0) throw new Error('Você não tem este item.');
      const item = requireItem(action.itemId);
      removeItems(hero, action.itemId, 1);
      events.push({ type: 'narration', text: `Você larga ${itemLabel(item)} pelo caminho.` });
      return;
    }
  }
}
