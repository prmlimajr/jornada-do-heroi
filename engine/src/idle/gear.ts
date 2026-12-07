/**
 * Equipamento no idle: o que vale a pena equipar, comprar e vender.
 *
 * Armas: só versões melhores (encantadas) da arma que o herói já usa; quem conjura magias
 * troca a arma corpo a corpo por um foco (cajado arcano). Armaduras e escudos: o que der mais
 * Defesa entre o que a classe sabe usar.
 */
import { defense } from '../character/derive';
import type { Character } from '../character/types';
import { heroSpells } from '../combat/attack';
import { getItem } from '../content/items';
import { cannotEquip, slotFor } from '../items/inventory';
import type { EquipmentSlot, Item } from '../items/types';

/** "espada-longa-2" → "espada-longa". */
const family = (itemId: string) => itemId.replace(/-\d$/, '');

function withItem(hero: Character, itemId: string): Character {
  return { ...hero, inventory: [...hero.inventory, { itemId, qty: 1 }] };
}

/** A classe (com os poderes) sabe usar o item? */
export function canUse(hero: Character, itemId: string): boolean {
  const reason = cannotEquip(withItem(hero, itemId), itemId);
  return reason === null || reason === 'Este item já está equipado.';
}

/**
 * Quanto o item vale no espaço dele para este herói, ou null se não serve
 * (outra família de arma, classe sem proficiência, escudo com arma de duas mãos).
 */
export function gearScore(hero: Character, itemId: string): number | null {
  const item = getItem(itemId);
  if (!item) return null;
  const slot = slotFor(item);
  if (!slot || !canUse(hero, itemId)) return null;
  if (item.category === 'arma') {
    const current = hero.equipment[slot];
    const magic = item.magic ?? 0;
    const caster = heroSpells(hero).length > 0;
    if (slot === 'melee' && caster && item.focus) return 10 + magic;
    if (!current) return magic;
    const currentItem = getItem(current);
    if (slot === 'melee' && caster && currentItem?.category === 'arma' && currentItem.focus) {
      return item.focus ? 10 + magic : null;
    }
    return family(current) === family(itemId) ? magic : null;
  }
  if (item.category === 'escudo') {
    const melee = hero.equipment.melee ? getItem(hero.equipment.melee) : null;
    if (melee?.category === 'arma' && melee.twoHanded) return null;
  }
  const probe = { ...hero, equipment: { ...hero.equipment, [slot]: itemId } };
  return defense(probe);
}

/** Pontuação do que está equipado agora no espaço (−∞ se vazio). */
export function currentScore(hero: Character, slot: EquipmentSlot): number {
  const current = hero.equipment[slot];
  if (!current) return slot === 'armor' || slot === 'shield' ? defense(hero) : -Infinity;
  return gearScore(hero, current) ?? -Infinity;
}

/** Quanto o item melhora o espaço dele (≤ 0: não melhora). */
export function gearGain(hero: Character, item: Item): number {
  const slot = slotFor(item);
  if (!slot) return 0;
  const score = gearScore(hero, item.id);
  if (score === null) return 0;
  return score - currentScore(hero, slot);
}

/** O melhor item da mochila para equipar agora, ou null. */
export function bestEquipUpgrade(hero: Character): string | null {
  let best: { id: string; gain: number } | null = null;
  for (const stack of hero.inventory) {
    const item = getItem(stack.itemId);
    if (!item || !slotFor(item)) continue;
    if (Object.values(hero.equipment).includes(stack.itemId)) continue;
    if (cannotEquip(hero, stack.itemId) !== null) continue;
    const gain = gearGain(hero, item);
    if (gain > 0 && (!best || gain > best.gain)) best = { id: stack.itemId, gain };
  }
  return best?.id ?? null;
}
