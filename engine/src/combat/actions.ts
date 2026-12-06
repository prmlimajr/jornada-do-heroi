import { formatModifier } from '../character/attributes';
import { skillBonus } from '../character/derive';
import { SKILLS } from '../character/skills';
import type { GameState, PlayerAction } from '../game/state';
import {
  DEFEND_BONUS,
  RANGED_IN_MELEE_PENALTY,
  SNEAK_ATTACK_DICE,
  SPECIAL_ATTACK_BONUS,
  SPECIAL_ATTACK_COST,
  hasFeature,
  heroAttackBonus,
  heroDamageText,
  heroSpells,
  heroWeapon,
  isDown,
  label,
  spellAttackBonus,
} from './attack';
import { isMonsterKnown, requireCombat, requireMonster, sneakApplies } from './combat';
import { DAMAGE_TYPE_NAMES, type Combatant } from './types';
import { useItemViews } from '../items/actions';

/** Uma ação que a UI pode oferecer: texto + a ação a mandar para o `step`. */
export interface ActionView {
  id: string;
  label: string;
  detail: string | null;
  locked: boolean;
  action: PlayerAction;
}

export function combatActions(state: GameState): ActionView[] {
  const combat = requireCombat(state);
  const hero = state.character;
  const alive = combat.enemies.filter((e) => !isDown(e));
  const near = alive.filter((e) => e.distance === 'perto');
  const far = alive.filter((e) => e.distance === 'longe');
  const engaged = near.length > 0;
  const melee = heroWeapon(hero, 'melee');
  const ranged = heroWeapon(hero, 'ranged');
  const meleeBonus = heroAttackBonus(hero, melee);
  const rangedBonus = ranged
    ? heroAttackBonus(hero, ranged) - (engaged ? RANGED_IN_MELEE_PENALTY : 0)
    : 0;
  const sneak = (e: Combatant) => (sneakApplies(state, e) ? ` +${SNEAK_ATTACK_DICE} furtivo` : '');

  const views: ActionView[] = [];
  const add = (id: string, text: string, detail: string | null, action: PlayerAction) =>
    views.push({ id, label: text, detail, locked: false, action });

  // Magias
  for (const spell of heroSpells(hero)) {
    if (hero.mp < spell.cost) continue;
    const element = spell.elements.includes(combat.spellElement)
      ? combat.spellElement
      : spell.elements[0]!;
    for (const e of alive) {
      add(
        `cast:${spell.id}:${e.id}`,
        `Lançar ${spell.name} de ${DAMAGE_TYPE_NAMES[element]} contra ${label(e)}`,
        `${SKILLS[spell.attackSkill].name} ${formatModifier(spellAttackBonus(hero, spell))} · ` +
          `${spell.damage} · ${spell.cost} PM`,
        { type: 'cast', spellId: spell.id, targetId: e.id },
      );
    }
  }

  // Ataque especial
  if (hasFeature(hero, 'ataque-especial') && hero.mp >= SPECIAL_ATTACK_COST) {
    for (const e of near) {
      add(
        `attack-special:${e.id}`,
        `Ataque especial contra ${label(e)}`,
        `Luta ${formatModifier(meleeBonus + SPECIAL_ATTACK_BONUS)} · ${heroDamageText(hero, melee)} · ` +
          `${SPECIAL_ATTACK_COST} PM`,
        { type: 'attack', targetId: e.id, weapon: 'melee', special: true },
      );
    }
  }

  for (const e of near) {
    add(
      `attack-melee:${e.id}`,
      `Atacar ${label(e)} com ${melee.article} ${melee.name}`,
      `Luta ${formatModifier(meleeBonus)} · ${heroDamageText(hero, melee)}${sneak(e)}`,
      { type: 'attack', targetId: e.id, weapon: 'melee' },
    );
  }
  // Com inimigos perto, atirar só faz sentido em quem está longe.
  if (ranged) {
    for (const e of engaged ? far : alive) {
      add(
        `attack-ranged:${e.id}`,
        `Atacar ${label(e)} com ${ranged.article} ${ranged.name}`,
        `Pontaria ${formatModifier(rangedBonus)}${engaged ? ' (inimigo perto)' : ''} · ` +
          `${heroDamageText(hero, ranged)}${sneak(e)}`,
        { type: 'attack', targetId: e.id, weapon: 'ranged' },
      );
    }
  }
  for (const e of far) {
    add(`approach:${e.id}`, `Avançar até ${label(e)}`, 'turno inteiro', {
      type: 'approach',
      targetId: e.id,
    });
  }
  views.push(...useItemViews(state));
  add('defend', 'Defender-se', `+${DEFEND_BONUS} na Defesa até seu próximo turno`, {
    type: 'defend',
  });
  const toExamine = alive.filter(
    (x) => !combat.examined.includes(x.id) && !isMonsterKnown(state, x.monsterId),
  );
  // Um exame por tipo de monstro basta.
  const examineOnce = toExamine.filter(
    (x, i) => toExamine.findIndex((y) => y.monsterId === x.monsterId) === i,
  );
  for (const e of examineOnce) {
    const { skill, dc } = requireMonster(e.monsterId).knowledge;
    add(
      `examine:${e.id}`,
      `Examinar ${label(e)}`,
      `${SKILLS[skill].name} ${formatModifier(skillBonus(hero, skill))}, CD ${dc} · ação livre`,
      { type: 'examine', targetId: e.id },
    );
  }
  const elements = [...new Set(heroSpells(hero).flatMap((s) => s.elements))];
  if (elements.length > 1) {
    const next = elements[(elements.indexOf(combat.spellElement) + 1) % elements.length]!;
    add(
      'element',
      `Mudar suas magias para ${DAMAGE_TYPE_NAMES[next]}`,
      `agora: ${DAMAGE_TYPE_NAMES[combat.spellElement]} · ação livre`,
      { type: 'setElement', element: next },
    );
  }
  if (engaged) {
    add('retreat', 'Recuar e abrir distância', 'turno inteiro', { type: 'retreat' });
  }
  if (combat.spec.canFlee !== false) {
    const flee = Math.max(skillBonus(hero, 'atletismo'), skillBonus(hero, 'acrobacia'));
    add('flee', 'Fugir', `${formatModifier(flee + (engaged ? 0 : 5))} contra os inimigos`, {
      type: 'flee',
    });
  }
  return views;
}

/** Estado de saúde aproximado de um inimigo, para quem não o examinou. */
export function healthLabel(enemy: Combatant): string {
  if (isDown(enemy)) return 'fora de combate';
  const ratio = enemy.hp / enemy.maxHp;
  if (ratio === 1) return 'ileso';
  if (ratio > 0.5) return 'ferido';
  if (ratio > 0.25) return 'muito ferido';
  return 'quase caindo';
}
