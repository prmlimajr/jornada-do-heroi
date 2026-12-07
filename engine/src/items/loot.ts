import { scaledGold } from '../meta/difficulty';
import { roll } from '../core/dice';
import type { Rng } from '../core/rng';
import { getLootTable, lootTableForNd, type LootTable } from '../content/tables/loot';
import type { Combatant } from '../combat/types';
import { getMonster } from '../content/monsters';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import { addItems } from './inventory';

/** Soma de várias rolagens: ouro e itens. */
export interface Loot {
  gold: number;
  items: Map<string, number>;
}

const emptyLoot = (): Loot => ({ gold: 0, items: new Map() });

/** Rola uma vez na tabela (por peso) e soma o resultado em `loot`. */
export function rollTable(table: LootTable, rng: Rng, loot: Loot): void {
  const total = table.entries.reduce((sum, e) => sum + e.weight, 0);
  let pick = rng.int(1, total);
  const entry = table.entries.find((e) => (pick -= e.weight) <= 0);
  if (!entry) return;
  if (entry.gold) loot.gold += Math.max(0, roll(entry.gold, rng).total);
  for (const { itemId, qty } of entry.items ?? []) {
    loot.items.set(itemId, (loot.items.get(itemId) ?? 0) + (qty ?? 1));
  }
}

/** Entrega o loot ao herói: ouro e itens (o que não couber fica para trás). */
export function grantLoot(loot: Loot, state: GameState, events: GameEvent[]): void {
  if (loot.gold > 0) {
    state.gold += scaledGold(state, loot.gold);
    events.push({ type: 'gold', amount: loot.gold, total: state.gold });
  }
  for (const [itemId, qty] of loot.items) addItems(state.character, itemId, qty, events);
}

/** Efeito `rollLoot` das cenas. */
export function rollLootEffect(
  tableId: string,
  times: number,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): void {
  const table = getLootTable(tableId);
  if (!table) throw new Error(`Tabela de loot desconhecida: ${tableId}`);
  const loot = emptyLoot();
  for (let i = 0; i < times; i++) rollTable(table, rng, loot);
  if (loot.gold === 0 && loot.items.size === 0) {
    events.push({ type: 'narration', text: 'Nada de valor.' });
  }
  grantLoot(loot, state, events);
}

/** Loot dos inimigos derrubados: cada um rola na tabela do seu ND ("dobro" rola duas vezes). */
export function combatLoot(
  enemies: readonly Combatant[],
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): void {
  const loot = emptyLoot();
  let rolled = false;
  for (const enemy of enemies) {
    if (enemy.hp > 0) continue;
    const monster = getMonster(enemy.monsterId);
    const treasure = monster?.treasure ?? 'padrao';
    if (!monster || treasure === 'nenhum') continue;
    const table = lootTableForNd(monster.nd);
    if (!table) continue;
    const times = treasure === 'dobro' ? 2 : 1;
    for (let i = 0; i < times; i++) rollTable(table, rng, loot);
    rolled = true;
  }
  if (!rolled) return;
  if (loot.gold === 0 && loot.items.size === 0) {
    events.push({
      type: 'narration',
      text: 'Você revista os inimigos, mas não acha nada de valor.',
    });
    return;
  }
  events.push({ type: 'narration', text: 'Você revista os inimigos caídos.' });
  grantLoot(loot, state, events);
}
