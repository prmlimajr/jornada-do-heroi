import { requireItem } from '../content/items';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import {
  addItems,
  carryCapacity,
  equippedIn,
  itemCount,
  itemLabel,
  removeItems,
  usedSlots,
} from '../items/inventory';
import type { Item } from '../items/types';

/** A loja paga metade do preço; tesouros (feitos para vender) valem o preço inteiro. */
export function sellPrice(item: Item): number {
  return item.category === 'tesouro' ? item.price : Math.floor(item.price / 2);
}

/** Quantas unidades podem ser vendidas (o que está equipado não). */
export function sellableCount(state: GameState, itemId: string): number {
  const c = state.character;
  return itemCount(c, itemId) - equippedIn(c, itemId).length;
}

/** Compra um item: só cobra se couber na mochila. */
export function buyItem(state: GameState, itemId: string, price: number, events: GameEvent[]) {
  const item = requireItem(itemId);
  const c = state.character;
  if (state.gold < price) {
    events.push({ type: 'narration', text: 'Você não tem ouro suficiente.' });
    return;
  }
  if (item.slots > 0 && usedSlots(c) + item.slots > carryCapacity(c)) {
    events.push({
      type: 'narration',
      text: `Não cabe mais nada na mochila. Venda ou largue algo antes de comprar ${itemLabel(item)}.`,
    });
    return;
  }
  state.gold -= price;
  events.push({ type: 'gold', amount: -price, total: state.gold });
  addItems(c, itemId, 1, events);
}

/** Vende uma unidade (que não esteja equipada). */
export function sellItem(state: GameState, itemId: string, price: number, events: GameEvent[]) {
  if (sellableCount(state, itemId) <= 0) {
    events.push({ type: 'narration', text: 'Você não tem isso para vender.' });
    return;
  }
  removeItems(state.character, itemId, 1, events);
  state.gold += price;
  events.push({ type: 'gold', amount: price, total: state.gold });
}
