import { finalAttributes, type CharacterBuild } from '../character/derive';
import { TRAINED_BONUS } from '../character/skills';
import { roll } from '../core/dice';
import type { Rng } from '../core/rng';
import { isWeapon, requireItem } from '../content/items';
import { getSpell, type Spell } from '../content/spells';
import { heroPowers, powerEffects, sumEffects } from '../powers/powers';
import type { Power, PowerAction } from '../powers/types';
import type { Article, Combatant, DamageType, Monster, Weapon } from './types';

/** Penalidade em ataques à distância quando há inimigo corpo a corpo. */
export const RANGED_IN_MELEE_PENALTY = 5;
export const DEFEND_BONUS = 5;

/** Bônus de "Defender-se": +5, mais o dos poderes (Postura Defensiva). */
export function defendBonus(c: CharacterBuild): number {
  return DEFEND_BONUS + sumEffects(c, 'defendBonus');
}
export const WEAKNESS_MULTIPLIER = 1.5;
/** Dado do Ataque Furtivo; cada efeito `sneakAttack` soma um. */
export const SNEAK_DIE = 6;

/** Dados do Ataque Furtivo do herói ("2d6"), ou null se ele não tem. */
export function sneakDice(c: CharacterBuild): string | null {
  const count = powerEffects(c, 'sneakAttack').length;
  return count > 0 ? `${count}d${SNEAK_DIE}` : null;
}

export function heroSpells(c: CharacterBuild): Spell[] {
  return powerEffects(c, 'spell').map(({ spellId }) => {
    const spell = getSpell(spellId);
    if (!spell) throw new Error(`Magia desconhecida: ${spellId}`);
    return spell;
  });
}

export type Technique = Power & { action: Extract<PowerAction, { kind: 'technique' }> };

/** Técnicas de arma que o herói conhece (Ataque Especial, Truque Sujo...). */
export function heroTechniques(c: CharacterBuild): Technique[] {
  return heroPowers(c).filter((p): p is Technique => p.action?.kind === 'technique');
}

export function techniqueFits(t: Technique, kind: 'melee' | 'ranged'): boolean {
  return t.action.weapon === 'any' || t.action.weapon === kind;
}

/** Bônus mágico do foco arcano equipado (cajado), ou 0. */
function focusBonus(c: CharacterBuild): number {
  const id = c.equipment.melee;
  const item = id ? requireItem(id) : null;
  return item && isWeapon(item) && item.focus ? (item.magic ?? 0) : 0;
}

/** Ataque mágico = ½ nível + atributo da magia + 2 se treinado na perícia + poderes + foco. */
export function spellAttackBonus(c: CharacterBuild, spell: Spell): number {
  const trained = c.trainedSkills.includes(spell.attackSkill) ? TRAINED_BONUS : 0;
  return (
    Math.floor(c.level / 2) +
    finalAttributes(c)[spell.attackAttribute] +
    trained +
    sumEffects(c, 'spellAttack') +
    focusBonus(c)
  );
}

/** Bônus no dano das magias: poderes (Potência Arcana) + foco arcano. */
export function spellDamageBonus(c: CharacterBuild): number {
  return sumEffects(c, 'spellDamage') + focusBonus(c);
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

const forWeapon = (weapon: Weapon) => (e: { weapon?: 'melee' | 'ranged' }) =>
  !e.weapon || e.weapon === weapon.kind;

/** Bônus de ataque = ½ nível + atributo da arma + 2 se treinado em Luta/Pontaria + poderes + mágico. */
export function heroAttackBonus(c: CharacterBuild, weapon: Weapon): number {
  const skill = weapon.kind === 'melee' ? 'luta' : 'pontaria';
  const trained = c.trainedSkills.includes(skill) ? TRAINED_BONUS : 0;
  return (
    Math.floor(c.level / 2) +
    finalAttributes(c)[weapon.attackAttribute] +
    trained +
    sumEffects(c, 'attack', forWeapon(weapon)) +
    (weapon.magic ?? 0)
  );
}

/** Bônus de dano = atributo de dano da arma + poderes + bônus mágico. */
export function heroDamageBonus(c: CharacterBuild, weapon: Weapon): number {
  const attribute = weapon.damageAttribute ? finalAttributes(c)[weapon.damageAttribute] : 0;
  return attribute + sumEffects(c, 'damage', forWeapon(weapon)) + (weapon.magic ?? 0);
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
