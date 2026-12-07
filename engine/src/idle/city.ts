/**
 * Política da cidade, sem memória: cada lugar decide só pelo estado. A praça "olha" a taverna,
 * a loja e o templo (montando a cena deles sobre o estado atual) e só vai até lá se houver
 * algo a fazer, então nunca fica andando em círculos.
 */
import { maxHp, maxMp } from '../character/derive';
import { REGIONS, requireRegion } from '../content/world/regions';
import { getItem } from '../content/items';
import { availableActions } from '../game/step';
import type { GameState } from '../game/state';
import { cityId, templeCost } from '../world/city';
import { carryCapacity, usedSlots } from '../items/inventory';
import type { Item } from '../items/types';
import { gearGain } from './gear';
import { IDLE_PROFILES, type IdleSettings } from './types';

/** Escolha numa cena da cidade, ou uma pausa (pronto para viajar, com a viagem desligada). */
export type CityStep = { choice: string } | { pause: 'regiao' };

const POTIONS = ['pocao-de-cura-superior', 'pocao-de-cura-maior', 'pocao-de-cura'];

const ids = (state: GameState) =>
  availableActions(state)
    .filter((a) => !a.locked)
    .map((a) => a.id);

const place = (state: GameState) => state.sceneId.split('.')[2] ?? 'praca';

export function potionCount(state: GameState): number {
  return state.character.inventory
    .filter((s) => s.itemId.startsWith('pocao-de-cura'))
    .reduce((sum, s) => sum + s.qty, 0);
}

function region(state: GameState) {
  return requireRegion(state.world!.regionId);
}

/** Próxima região, se o herói já tem nível para ela (com a margem do estilo). */
function readyForNext(state: GameState, settings: IdleSettings) {
  const here = region(state);
  const next = REGIONS[REGIONS.indexOf(here) + 1];
  if (!next) return null;
  const margin = IDLE_PROFILES[settings.style].travelMargin;
  return state.character.level >= next.levels[0] + margin ? next : null;
}

const wounded = (state: GameState) => {
  const hero = state.character;
  return hero.hp < maxHp(hero) * 0.9 || hero.mp < maxMp(hero) * 0.5;
};

function templeChoice(state: GameState): string | null {
  return wounded(state) && ids(state).includes('cura') ? 'cura' : null;
}

function tavernChoice(state: GameState, settings: IdleSettings): string | null {
  const available = ids(state);
  const has = (id: string) => available.includes(id);
  const world = state.world!;
  const here = region(state);
  const next = readyForNext(state, settings);
  const hero = state.character;

  const claim = available.find((id) => id.startsWith('entregar:'));
  if (claim) return claim;
  const tired = hero.hp < maxHp(hero) / 2 || hero.mp < maxMp(hero) / 2;
  if (tired && has('palheiro') && state.gold < templeCost(hero.level)) return 'palheiro';
  const accept = world.offers.find((q) => {
    if (!has(`aceitar:${q.id}`)) return false;
    // De partida: só entregas para a próxima região.
    if (q.deliverTo) {
      const to = REGIONS.find((r) => r.id === q.deliverTo);
      const nextIndex = REGIONS.indexOf(here) + 1;
      return !!to && to === REGIONS[nextIndex] && hero.level >= to.levels[0] - 1;
    }
    return !next;
  });
  if (accept) return `aceitar:${accept.id}`;
  // Missões de outra região, ou que ficariam para trás na partida: desiste.
  const stale = world.quests.find(
    (q) => !q.done && !q.deliverTo && (q.regionId !== here.id || !!next),
  );
  if (stale) return `desistir:${stale.id}`;
  return null;
}

/** Quantos de um consumível guardar: poções de cura um pouco além da meta; o resto, 2. */
function keepCount(item: Item, settings: IdleSettings): number {
  const heals = item.category === 'consumivel' && item.effects.some((e) => e.type === 'heal');
  return heals ? IDLE_PROFILES[settings.style].potionTarget + 2 : 2;
}

function shopChoice(state: GameState, settings: IdleSettings): string | null {
  const available = ids(state);
  const hero = state.character;
  const reserve = templeCost(hero.level) * 2;
  const fits = (item: Item) => usedSlots(hero) + item.slots <= carryCapacity(hero);
  const count = (itemId: string) =>
    hero.inventory.filter((s) => s.itemId === itemId).reduce((sum, s) => sum + s.qty, 0);
  // Vender: equipamento que não melhora nada e consumíveis em excesso.
  const sell = available.find((id) => {
    if (!id.startsWith('vender:')) return false;
    const item = getItem(id.slice('vender:'.length))!;
    if (item.category === 'consumivel') return count(item.id) > keepCount(item, settings);
    return gearGain(hero, item) <= 0;
  });
  if (sell) return sell;
  let best: { id: string; gain: number } | null = null;
  for (const id of available) {
    if (!id.startsWith('comprar:')) continue;
    const item = getItem(id.slice('comprar:'.length))!;
    if (item.category === 'consumivel' || state.gold - item.price < reserve) continue;
    if (!fits(item)) continue;
    const gain = gearGain(hero, item);
    if (gain > 0 && (!best || gain > best.gain)) best = { id, gain };
  }
  if (best) return best.id;
  if (potionCount(state) < IDLE_PROFILES[settings.style].potionTarget) {
    for (const potion of POTIONS) {
      const id = `comprar:${potion}`;
      const item = getItem(potion)!;
      if (available.includes(id) && state.gold - item.price >= reserve / 2 && fits(item)) return id;
    }
  }
  return null;
}

/** O que fazer em `lugar` se o herói estivesse lá agora (null = nada). */
function wouldDo(state: GameState, settings: IdleSettings, lugar: string): string | null {
  const there = { ...state, sceneId: cityId(region(state).id, lugar) };
  if (lugar === 'templo') return templeChoice(there);
  if (lugar === 'taverna') return tavernChoice(there, settings);
  return shopChoice(there, settings);
}

export function cityChoice(state: GameState, settings: IdleSettings): CityStep {
  const here = region(state);
  switch (place(state)) {
    case 'praca': {
      for (const lugar of ['templo', 'taverna', 'loja']) {
        if (wouldDo(state, settings, lugar)) return { choice: lugar };
      }
      const next = readyForNext(state, settings);
      const pendingHere = state.world!.quests.some(
        (q) => !q.done && !q.deliverTo && q.regionId === here.id,
      );
      if (next && !pendingHere)
        return settings.travel ? { choice: 'estradas' } : { pause: 'regiao' };
      return { choice: 'portao' };
    }
    case 'templo':
      return { choice: templeChoice(state) ?? 'voltar' };
    case 'taverna':
      return { choice: tavernChoice(state, settings) ?? 'voltar' };
    case 'loja':
      return { choice: shopChoice(state, settings) ?? 'voltar' };
    case 'portao': {
      // Depois de uma caçada: se há o que fazer na cidade (curar, entregar, comprar), volta.
      // É o mesmo teste da praça, então ela não manda de volta para cá.
      if (['templo', 'taverna', 'loja'].some((l) => wouldDo(state, settings, l))) {
        return { choice: 'voltar' };
      }
      const available = ids(state);
      const hunt = available.find((id) => id.startsWith('cacar:'));
      const quest = available.find((id) => id.startsWith('missao:'));
      return { choice: hunt ?? quest ?? 'explorar' };
    }
    case 'estradas': {
      const next = readyForNext(state, settings);
      const id = next ? `viajar:${next.id}` : null;
      return { choice: id && ids(state).includes(id) ? id : 'voltar' };
    }
    default:
      return { choice: 'voltar' };
  }
}

/** Escolha nas cenas de estrada: luta, compra poção do mascate se faltar, ajuda e segue. */
export function roadChoice(state: GameState, settings: IdleSettings): string | null {
  const available = ids(state);
  const wantPotions = potionCount(state) < IDLE_PROFILES[settings.style].potionTarget;
  return (
    ['lutar', 'comprar', 'revirar', 'ajudar', 'contornar', 'seguir'].find(
      (id) => available.includes(id) && (id !== 'comprar' || wantPotions),
    ) ??
    available[0] ??
    null
  );
}
