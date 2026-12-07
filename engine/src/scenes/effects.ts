import { maxHp, maxMp } from '../character/derive';
import { roll } from '../core/dice';
import type { Rng } from '../core/rng';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import { addItems, removeItems } from '../items/inventory';
import { rollLootEffect } from '../items/loot';
import { questAction } from '../world/quests';
import { buyItem, sellItem } from '../world/shop';
import { arrive } from '../world/travel';
import { evaluateAll } from './conditions';
import type { Effect } from './types';

/** Os efeitos sempre terminam a aventura (direto ou nos dois ramos de um `if`)? */
export function endsAdventure(effects: readonly Effect[] | undefined): boolean {
  return (effects ?? []).some(
    (e) =>
      e.type === 'endAdventure' ||
      (e.type === 'if' && endsAdventure(e.then) && endsAdventure(e.else)),
  );
}

/**
 * Aplica efeitos ao estado (que já é uma cópia de trabalho dentro do `step`).
 * Para de aplicar se o herói morrer ou a aventura terminar.
 */
export function applyEffects(
  effects: readonly Effect[] | undefined,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): void {
  for (const effect of effects ?? []) {
    if (state.status !== 'playing') return;
    applyEffect(effect, state, rng, events);
  }
}

function applyEffect(effect: Effect, state: GameState, rng: Rng, events: GameEvent[]): void {
  const hero = state.character;
  switch (effect.type) {
    case 'setFlag':
      state.flags[effect.flag] = effect.value ?? 1;
      return;
    case 'addXp':
      state.xp += effect.amount;
      events.push({ type: 'xp', amount: effect.amount, total: state.xp });
      return;
    case 'addGold':
      state.gold = Math.max(0, state.gold + effect.amount);
      events.push({ type: 'gold', amount: effect.amount, total: state.gold });
      return;
    case 'damage': {
      const amount = Math.max(1, roll(effect.dice, rng).total);
      hero.hp = Math.max(0, hero.hp - amount);
      events.push({ type: 'damage', amount, hp: hero.hp, maxHp: maxHp(hero) });
      if (hero.hp === 0) {
        const cause = effect.cause ?? 'os perigos da aventura';
        state.status = 'dead';
        state.stats.deathCause = cause;
        events.push({ type: 'death', name: hero.name, cause });
      }
      return;
    }
    case 'heal': {
      const max = maxHp(hero);
      const wanted = effect.dice === 'full' ? max : Math.max(0, roll(effect.dice, rng).total);
      const amount = Math.min(wanted, max - hero.hp);
      hero.hp += amount;
      events.push({ type: 'heal', amount, hp: hero.hp, maxHp: max });
      return;
    }
    case 'restoreMp': {
      const max = maxMp(hero);
      const wanted = effect.dice === 'full' ? max : Math.max(0, roll(effect.dice, rng).total);
      const amount = Math.min(wanted, max - hero.mp);
      hero.mp += amount;
      events.push({ type: 'mp', amount, mp: hero.mp, maxMp: max });
      return;
    }
    case 'addItem':
      addItems(hero, effect.itemId, effect.qty ?? 1, events);
      return;
    case 'removeItem':
      removeItems(hero, effect.itemId, effect.qty ?? 1, events);
      return;
    case 'rollLoot':
      rollLootEffect(effect.table, effect.times ?? 1, state, rng, events);
      return;
    case 'if':
      applyEffects(evaluateAll(effect.when, state) ? effect.then : effect.else, state, rng, events);
      return;
    case 'buy':
      buyItem(state, effect.itemId, effect.price, events);
      return;
    case 'sell':
      sellItem(state, effect.itemId, effect.price, events);
      return;
    case 'quest':
      questAction(state, effect.action, effect.questId, events);
      return;
    case 'arrive':
      arrive(state, rng, effect.regionId, events);
      return;
    case 'endAdventure':
      state.status = 'finished';
      state.result = effect.result;
      events.push({ type: 'adventureEnd', result: effect.result });
      return;
  }
}
