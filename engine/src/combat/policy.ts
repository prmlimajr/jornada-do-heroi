import { maxHp } from '../character/derive';
import { parseDice } from '../core/dice';
import { isConsumable, requireItem } from '../content/items';
import type { GameState, PlayerAction } from '../game/state';
import { heroPowers } from '../powers/powers';
import {
  RANGED_IN_MELEE_PENALTY,
  WEAKNESS_MULTIPLIER,
  heroAttackBonus,
  heroDamageBonus,
  heroSpells,
  heroTechniques,
  heroWeapon,
  isDown,
  sneakDice,
  spellAttackBonus,
  spellDamageBonus,
  techniqueFits,
  type Technique,
} from './attack';
import { heroDefense, isMonsterKnown, requireCombat, requireMonster, sneakApplies } from './combat';
import type { Combatant, DamageType } from './types';

function averageDice(expression: string): number {
  return parseDice(expression).reduce(
    (sum, t) => sum + t.sign * (t.kind === 'flat' ? t.value : (t.count * (t.sides + 1)) / 2),
    0,
  );
}

const hitChance = (bonus: number, defense: number) =>
  Math.min(0.95, Math.max(0.05, (21 - (defense - bonus)) / 20));

/** Ajusta o dano médio pelo que o herói sabe do monstro (bestiário). */
function knownAdjust(state: GameState, target: Combatant, average: number, type: DamageType) {
  const monster = requireMonster(target.monsterId);
  const known = state.bestiary[monster.id] ?? [];
  let result = average;
  if (known.includes(`resiste:${type}`)) {
    result = Math.max(0, result - (monster.resistances?.[type] ?? 0));
  }
  if (known.includes(`fraco:${type}`)) result *= WEAKNESS_MULTIPLIER;
  return result;
}

/** Dano esperado de um ataque com arma (e técnica), usando só o que o herói sabe. */
export function expectedDamage(
  state: GameState,
  target: Combatant,
  kind: 'melee' | 'ranged',
  technique: Technique | null = null,
): number {
  const combat = requireCombat(state);
  const hero = state.character;
  const weapon = heroWeapon(hero, kind);
  if (!weapon) return 0;
  const engaged = combat.enemies.some((e) => !isDown(e) && e.distance === 'perto');
  const penalty = kind === 'ranged' && engaged ? RANGED_IN_MELEE_PENALTY : 0;
  const bonus = heroAttackBonus(hero, weapon) - penalty + (technique?.action.attackBonus ?? 0);
  const sneak = sneakApplies(state, target) ? averageDice(sneakDice(hero) ?? '0') : 0;
  const extra = technique?.action.extraDice ? averageDice(technique.action.extraDice) : 0;
  const average =
    Math.max(1, averageDice(weapon.damage) + heroDamageBonus(hero, weapon)) + sneak + extra;
  const defense = requireMonster(target.monsterId).defense;
  return hitChance(bonus, defense) * knownAdjust(state, target, average, weapon.damageType);
}

/** Dano médio que um inimigo causa por turno (para valorizar atordoar). */
function threat(state: GameState, enemy: Combatant): number {
  const monster = requireMonster(enemy.monsterId);
  const attack = monster.attacks[0];
  if (!attack) return 0;
  return hitChance(attack.bonus, heroDefense(state)) * averageDice(attack.damage);
}

export interface CombatPolicyOptions {
  /** Foge quando os PV caem abaixo desta fração dos PV máximos (0 = nunca foge). */
  fleeBelow?: number;
  /** Bebe uma poção de cura quando os PV caem a esta fração (padrão 0,5). */
  healBelow?: number;
}

interface Candidate {
  action: PlayerAction;
  score: number;
  /** Ação livre a fazer antes (trocar o elemento da magia). */
  before?: PlayerAction;
}

/**
 * Política simples: examina cada inimigo (ação livre) e então escolhe a ação de maior dano
 * esperado, priorizando alvos de `victoryWhen`. Usa magias, técnicas e poderes quando valem
 * a pena. Usada pelo simulador e, no futuro, pelo modo idle.
 */
export function simpleCombatPolicy(
  state: GameState,
  options: CombatPolicyOptions = {},
): PlayerAction {
  const combat = requireCombat(state);
  const hero = state.character;
  const alive = combat.enemies.filter((e) => !isDown(e));

  const unexamined = alive.find(
    (e) => !combat.examined.includes(e.id) && !isMonsterKnown(state, e.monsterId),
  );
  if (unexamined) return { type: 'examine', targetId: unexamined.id };

  // Poção quando os PV estão baixos; tônico quando faltam PM para a magia.
  const usable = (effect: 'heal' | 'restoreMp') =>
    hero.inventory.find((s) => {
      const item = requireItem(s.itemId);
      return isConsumable(item) && item.combat && item.effects.some((e) => e.type === effect);
    });
  const potion = usable('heal');
  if (potion && hero.hp <= maxHp(hero) * (options.healBelow ?? 0.5)) {
    return { type: 'useItem', itemId: potion.itemId };
  }
  const spells = heroSpells(hero);
  const tonic = usable('restoreMp');
  if (tonic && spells.length > 0 && spells.every((s) => hero.mp < s.cost)) {
    return { type: 'useItem', itemId: tonic.itemId };
  }

  if (options.fleeBelow && combat.spec.canFlee !== false) {
    if (hero.hp < maxHp(hero) * options.fleeBelow) return { type: 'flee' };
  }

  // Poderes sem alvo: cura com PV baixos (antes de gastar poções), proteção no começo.
  for (const power of heroPowers(hero)) {
    const action = power.action;
    if (!action || action.kind === 'technique' || hero.mp < action.cost) continue;
    if (action.kind === 'heal' && hero.hp <= maxHp(hero) * 0.4) {
      return { type: 'usePower', powerId: power.id };
    }
    const spareMp = hero.mp - action.cost >= Math.min(...heroSpells(hero).map((s) => s.cost), 1);
    if (action.kind === 'ward' && combat.heroWard === 0 && combat.round === 1 && spareMp) {
      return { type: 'usePower', powerId: power.id };
    }
  }

  const priority = new Set(combat.spec.victoryWhen ?? []);
  const weightOf = (target: Combatant) =>
    (priority.has(target.id) ? 2 : 1) * (target.hp <= 3 ? 1.2 : 1);
  const candidates: Candidate[] = [];
  for (const target of alive) {
    const weight = weightOf(target);
    const defense = requireMonster(target.monsterId).defense;

    const kinds = (
      target.distance === 'perto' ? (['melee', 'ranged'] as const) : (['ranged'] as const)
    ).filter((kind) => heroWeapon(hero, kind));
    for (const kind of kinds) {
      candidates.push({
        action: { type: 'attack', targetId: target.id, weapon: kind },
        score: expectedDamage(state, target, kind) * weight,
      });
    }
    const kind = target.distance === 'perto' ? 'melee' : 'ranged';
    for (const t of heroTechniques(hero)) {
      if (hero.mp < t.action.cost || !techniqueFits(t, kind) || !heroWeapon(hero, kind)) continue;
      const damage = expectedDamage(state, target, kind, t);
      // Atordoar vale o dano que o alvo deixaria de causar.
      const weapon = heroWeapon(hero, kind)!;
      const chance = hitChance(
        heroAttackBonus(hero, weapon) + (t.action.attackBonus ?? 0),
        defense,
      );
      const stun = t.action.stun ? chance * threat(state, target) : 0;
      candidates.push({
        action: { type: 'attack', targetId: target.id, weapon: kind, technique: t.id },
        // PM é recurso: a técnica precisa ganhar com folga do ataque simples.
        score: (damage + stun) * weight * 0.85,
      });
    }
    for (const spell of heroSpells(hero)) {
      if (hero.mp < spell.cost || spell.area) continue;
      for (const element of spell.elements) {
        const average = knownAdjust(
          state,
          target,
          averageDice(spell.damage) + spellDamageBonus(hero),
          element,
        );
        const chance = spell.autoHit ? 1 : hitChance(spellAttackBonus(hero, spell), defense);
        const score = chance * average * weight - (element === combat.spellElement ? 0 : 0.01);
        const candidate: Candidate = {
          action: { type: 'cast', spellId: spell.id, targetId: target.id },
          score,
        };
        if (element !== combat.spellElement) candidate.before = { type: 'setElement', element };
        candidates.push(candidate);
      }
    }
  }
  // Magias de área: soma o dano esperado em todos os inimigos vivos.
  for (const spell of heroSpells(hero)) {
    if (hero.mp < spell.cost || !spell.area) continue;
    const element = spell.elements[0]!;
    const score = alive.reduce((sum, target) => {
      const defense = requireMonster(target.monsterId).defense;
      const raw = averageDice(spell.damage) + spellDamageBonus(hero);
      const average = knownAdjust(state, target, raw, element);
      return sum + hitChance(spellAttackBonus(hero, spell), defense) * average * weightOf(target);
    }, 0);
    candidates.push({ action: { type: 'cast', spellId: spell.id }, score: score * 0.9 });
  }

  // Alvo prioritário longe e sem bom ataque à distância: avance.
  const farPriority = alive.find((e) => priority.has(e.id) && e.distance === 'longe');
  if (farPriority) {
    const bestOnIt = Math.max(
      0,
      ...candidates
        .filter((c) => 'targetId' in c.action && c.action.targetId === farPriority.id)
        .map((c) => c.score / 2),
    );
    const strike = expectedDamage(state, { ...farPriority, distance: 'perto' }, 'melee');
    if (bestOnIt < strike * 0.6) return { type: 'approach', targetId: farPriority.id };
  }

  const best = candidates.reduce<Candidate | null>(
    (top, c) => (!top || c.score > top.score ? c : top),
    null,
  );
  if (!best) return { type: 'defend' };
  return best.before ?? best.action;
}
