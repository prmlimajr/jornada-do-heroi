import { formatModifier } from '../character/attributes';
import { skillBonus } from '../character/derive';
import { SKILLS } from '../character/skills';
import type { GameState, PlayerAction } from '../game/state';
import { maxHp } from '../character/derive';
import { heroPowers, powerEffects } from '../powers/powers';
import {
  RANGED_IN_MELEE_PENALTY,
  defendBonus,
  heroAttackBonus,
  heroDamageText,
  heroSpells,
  heroTechniques,
  heroWeapon,
  isDown,
  label,
  sneakDice,
  spellAttackBonus,
  spellDamageBonus,
  techniqueFits,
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
  const sneakText = (e: Combatant) =>
    sneakApplies(state, e) ? ` +${sneakDice(hero) ?? ''} furtivo` : '';

  const views: ActionView[] = [];
  const add = (id: string, text: string, detail: string | null, action: PlayerAction) =>
    views.push({ id, label: text, detail, locked: false, action });

  // Magias
  for (const spell of heroSpells(hero)) {
    if (hero.mp < spell.cost) continue;
    const element = spell.elements.includes(combat.spellElement)
      ? combat.spellElement
      : spell.elements[0]!;
    const name =
      spell.elements.length > 1 ? `${spell.name} de ${DAMAGE_TYPE_NAMES[element]}` : spell.name;
    const roll = spell.autoHit
      ? 'acerta sempre'
      : `${SKILLS[spell.attackSkill].name} ${formatModifier(spellAttackBonus(hero, spell))}`;
    const extra = spellDamageBonus(hero);
    const dice = extra ? `${spell.damage}+${extra}` : spell.damage;
    const detail = `${roll} · ${dice} ${DAMAGE_TYPE_NAMES[element]} · ${spell.cost} PM`;
    if (spell.area) {
      add(`cast:${spell.id}`, `Lançar ${name} em todos os inimigos`, detail, {
        type: 'cast',
        spellId: spell.id,
      });
      continue;
    }
    for (const e of alive) {
      add(`cast:${spell.id}:${e.id}`, `Lançar ${name} contra ${label(e)}`, detail, {
        type: 'cast',
        spellId: spell.id,
        targetId: e.id,
      });
    }
  }

  // Técnicas: corpo a corpo em quem está perto, à distância em quem está longe.
  for (const t of heroTechniques(hero)) {
    if (hero.mp < t.action.cost) continue;
    for (const e of alive) {
      const kind = e.distance === 'perto' ? 'melee' : 'ranged';
      const weapon = kind === 'melee' ? melee : ranged;
      if (!weapon || !techniqueFits(t, kind)) continue;
      // `rangedBonus` já desconta a penalidade de atirar com inimigo perto.
      const bonus = (kind === 'melee' ? meleeBonus : rangedBonus) + (t.action.attackBonus ?? 0);
      const extra = t.action.extraDice ? ` +${t.action.extraDice}` : '';
      const stun = t.action.stun ? ' · atordoa' : '';
      add(
        `technique:${t.id}:${e.id}`,
        `${t.actionLabel ?? t.name} contra ${label(e)}`,
        `${kind === 'melee' ? 'Luta' : 'Pontaria'} ${formatModifier(bonus)}` +
          `${kind === 'ranged' && engaged ? ' (inimigo perto)' : ''} · ` +
          `${heroDamageText(hero, weapon)}${extra}${sneakText(e)}${stun} · ${t.action.cost} PM`,
        { type: 'attack', targetId: e.id, weapon: kind, technique: t.id },
      );
    }
  }

  // Poderes sem alvo: cura e proteção.
  for (const power of heroPowers(hero)) {
    const action = power.action;
    if (!action || action.kind === 'technique' || hero.mp < action.cost) continue;
    if (action.kind === 'heal' && hero.hp >= maxHp(hero)) continue;
    if (action.kind === 'ward' && combat.heroWard >= action.defense) continue;
    const effect =
      action.kind === 'heal'
        ? `cura ${action.dice}${action.perLevel ? `+${action.perLevel * hero.level}` : ''} PV`
        : `+${action.defense} Defesa até o fim do combate`;
    add(`power:${power.id}`, power.actionLabel ?? power.name, `${effect} · ${action.cost} PM`, {
      type: 'usePower',
      powerId: power.id,
    });
  }

  for (const e of near) {
    add(
      `attack-melee:${e.id}`,
      `Atacar ${label(e)} com ${melee.article} ${melee.name}`,
      `Luta ${formatModifier(meleeBonus)} · ${heroDamageText(hero, melee)}${sneakText(e)}`,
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
          `${heroDamageText(hero, ranged)}${sneakText(e)}`,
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
  add('defend', 'Defender-se', `+${defendBonus(hero)} na Defesa até seu próximo turno`, {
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
    const free = powerEffects(hero, 'freeRetreat').length > 0;
    add('retreat', 'Recuar e abrir distância', free ? 'ação livre' : 'turno inteiro', {
      type: 'retreat',
    });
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
