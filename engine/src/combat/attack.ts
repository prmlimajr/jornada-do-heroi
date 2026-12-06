import { finalAttributes, requireClass, type CharacterBuild } from '../character/derive';
import { TRAINED_BONUS } from '../character/skills';
import { roll } from '../core/dice';
import type { Rng } from '../core/rng';
import { isWeapon, requireItem } from '../content/items';
import { getSpell, type Spell } from '../content/spells';
import type { Article, Combatant, DamageType, Monster, Weapon } from './types';

/** Penalidade em ataques à distância quando há inimigo corpo a corpo. */
export const RANGED_IN_MELEE_PENALTY = 5;
export const DEFEND_BONUS = 5;
export const WEAKNESS_MULTIPLIER = 1.5;
export const SPECIAL_ATTACK_BONUS = 4;
export const SPECIAL_ATTACK_COST = 1;
export const SNEAK_ATTACK_DICE = '1d6';

/** Tem a habilidade de classe (já liberada pelo nível)? */
export function hasFeature(c: CharacterBuild, featureId: string): boolean {
  return requireClass(c.classId).features.some((f) => f.id === featureId && f.level <= c.level);
}

export function heroSpells(c: CharacterBuild): Spell[] {
  return (requireClass(c.classId).spells ?? []).map((id) => {
    const spell = getSpell(id);
    if (!spell) throw new Error(`Magia desconhecida: ${id}`);
    return spell;
  });
}

/** Ataque mágico = ½ nível + atributo da magia + 2 se treinado na perícia da magia. */
export function spellAttackBonus(c: CharacterBuild, spell: Spell): number {
  const trained = c.trainedSkills.includes(spell.attackSkill) ? TRAINED_BONUS : 0;
  return Math.floor(c.level / 2) + finalAttributes(c)[spell.attackAttribute] + trained;
}

/** Sem arma corpo a corpo equipada, o herói luta com os punhos. */
export const UNARMED: Weapon = {
  id: 'desarmado',
  name: 'punhos',
  article: 'os',
  kind: 'melee',
  damage: '1d3',
  damageType: 'impacto',
  attackAttribute: 'for',
  damageAttribute: 'for',
  critRange: 20,
  critMultiplier: 2,
};

/** Arma equipada no espaço. Corpo a corpo vazio = desarmado; à distância vazio = null. */
export function heroWeapon(c: CharacterBuild, kind: 'melee'): Weapon;
export function heroWeapon(c: CharacterBuild, kind: 'melee' | 'ranged'): Weapon | null;
export function heroWeapon(c: CharacterBuild, kind: 'melee' | 'ranged'): Weapon | null {
  const id = c.equipment[kind];
  if (!id) return kind === 'melee' ? UNARMED : null;
  const item = requireItem(id);
  if (!isWeapon(item)) throw new Error(`Não é uma arma: ${id}`);
  return item;
}

/** Bônus de ataque = ½ nível + atributo da arma + 2 se treinado em Luta/Pontaria. */
export function heroAttackBonus(c: CharacterBuild, weapon: Weapon): number {
  const skill = weapon.kind === 'melee' ? 'luta' : 'pontaria';
  const trained = c.trainedSkills.includes(skill) ? TRAINED_BONUS : 0;
  return Math.floor(c.level / 2) + finalAttributes(c)[weapon.attackAttribute] + trained;
}

export function heroDamageBonus(c: CharacterBuild, weapon: Weapon): number {
  return weapon.damageAttribute ? finalAttributes(c)[weapon.damageAttribute] : 0;
}

/** "1d8+3", para mostrar nas opções. */
export function heroDamageText(c: CharacterBuild, weapon: Weapon): string {
  const bonus = heroDamageBonus(c, weapon);
  return bonus === 0 ? weapon.damage : `${weapon.damage}${bonus > 0 ? '+' : ''}${bonus}`;
}

/** Rola dano; no crítico, os dados são rolados `multiplier` vezes e o bônus soma uma vez. */
export function rollDamage(dice: string, bonus: number, multiplier: number, rng: Rng): number {
  let total = 0;
  for (let i = 0; i < multiplier; i++) {
    const r = roll(dice, rng);
    total += r.total - r.modifier;
    if (i === 0) total += r.modifier;
  }
  return Math.max(1, total + bonus);
}

export interface DamageResult {
  amount: number;
  resisted: boolean;
  weak: boolean;
}

/** Aplica resistência (redução) e fraqueza (+50%) de um monstro. */
export function adjustDamage(monster: Monster, amount: number, type: DamageType): DamageResult {
  const resist = monster.resistances?.[type] ?? 0;
  const weak = monster.weaknesses?.includes(type) ?? false;
  let result = Math.max(0, amount - resist);
  if (weak) result = Math.floor(result * WEAKNESS_MULTIPLIER);
  return { amount: result, resisted: resist > 0, weak };
}

/** "o rato gigante 1", "Aldo". */
export function label(c: { name: string; article: Article }): string {
  return c.article ? `${c.article} ${c.name}` : c.name;
}

export function isDown(c: Combatant): boolean {
  return c.hp <= 0;
}
