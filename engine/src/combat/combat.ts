import { defense, maxHp, skillBonus } from '../character/derive';
import { d20, roll } from '../core/dice';
import type { Rng } from '../core/rng';
import { getMonster } from '../content/monsters';
import { capitalize, type GameEvent } from '../game/events';
import type { CombatState, GameState, PlayerAction } from '../game/state';
import type { CombatSpec } from '../scenes/types';
import { useItem } from '../items/use';
import { heroFalls, rulesOf } from '../meta/difficulty';
import { heroPowers, powerEffects } from '../powers/powers';
import {
  RANGED_IN_MELEE_PENALTY,
  adjustDamage,
  defendBonus,
  heroAttackBonus,
  heroDamageBonus,
  heroSpells,
  heroTechniques,
  heroWeapon,
  isDown,
  label,
  rollDamage,
  sneakDice,
  spellAttackBonus,
  spellDamageBonus,
  techniqueFits,
  type Technique,
} from './attack';
import { DAMAGE_TYPE_NAMES, type Combatant, type DamageType, type Monster } from './types';

/** `rescued`: o herói caiu e ficou à beira da morte; a luta acaba como uma fuga. */
export type CombatStatus = 'ongoing' | 'victory' | 'fled' | 'rescued' | 'dead';

/** Marca no bestiário de que o monstro foi examinado com sucesso (tudo sobre ele é conhecido). */
export const KNOWN_FACT = 'examinado';

export function isMonsterKnown(state: GameState, monsterId: string): boolean {
  return state.bestiary[monsterId]?.includes(KNOWN_FACT) ?? false;
}

export function requireMonster(id: string): Monster {
  const monster = getMonster(id);
  if (!monster) throw new Error(`Monstro desconhecido: ${id}`);
  return monster;
}

export function requireCombat(state: GameState): CombatState {
  if (!state.combat) throw new Error('Não há combate em andamento.');
  return state.combat;
}

/** Defesa do herói, com o bônus de "defender-se" quando ativo. */
export function heroDefense(state: GameState): number {
  const combat = state.combat;
  const defending = combat?.heroDefending ? defendBonus(state.character) : 0;
  return defense(state.character) + defending + (combat?.heroWard ?? 0);
}

/** Monta os inimigos; `hpScale` vem da dificuldade. */
function buildEnemies(spec: CombatSpec, hpScale = 1): Combatant[] {
  const enemies: Combatant[] = [];
  for (const entry of spec.enemies) {
    const monster = requireMonster(entry.monster);
    const count = entry.count ?? 1;
    const numbered = count > 1;
    for (let i = 1; i <= count; i++) {
      const base = entry.id ?? monster.id;
      enemies.push({
        id: entry.id && !numbered ? entry.id : `${base}-${i}`,
        monsterId: monster.id,
        name: numbered ? `${monster.name} ${i}` : monster.name,
        article: monster.article,
        hp: Math.max(1, Math.round(monster.hp * hpScale)),
        maxHp: Math.max(1, Math.round(monster.hp * hpScale)),
        distance: entry.distance ?? 'perto',
        hasActed: false,
      });
    }
  }
  return enemies;
}

/** Começa o combate: monta os inimigos, rola iniciativa e deixa agir quem vem antes do herói. */
export function startCombat(
  spec: CombatSpec,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): CombatStatus {
  const enemies = buildEnemies(spec, rulesOf(state).enemyHp);
  const heroInit = d20(rng) + skillBonus(state.character, 'iniciativa');
  const rolls = enemies.map((e) => ({
    id: e.id,
    value: d20(rng) + requireMonster(e.monsterId).initiative,
  }));
  // Empate favorece o herói.
  const order = [{ id: 'hero', value: heroInit + 0.5 }, ...rolls]
    .sort((a, b) => b.value - a.value)
    .map((r) => r.id);

  const element = heroSpells(state.character)[0]?.elements[0] ?? 'fogo';
  const combat: CombatState = {
    enemies,
    order,
    round: 1,
    heroDefending: false,
    heroWard: 0,
    examined: [],
    spellElement: element,
    spec,
  };
  state.combat = combat;
  events.push({ type: 'combatStart', enemies: enemies.map(label) });
  events.push({
    type: 'initiative',
    order: order.map((id) => (id === 'hero' ? 'você' : label(findEnemy(combat, id)))),
  });

  return runEnemyTurns(state, rng, events, 0, order.indexOf('hero'));
}

function findEnemy(combat: CombatState, id: string): Combatant {
  const enemy = combat.enemies.find((e) => e.id === id);
  if (!enemy) throw new Error(`Inimigo desconhecido: ${id}`);
  return enemy;
}

function aliveEnemies(combat: CombatState): Combatant[] {
  return combat.enemies.filter((e) => !isDown(e));
}

function victoryReached(combat: CombatState): boolean {
  const targets = combat.spec.victoryWhen;
  if (targets?.length) return targets.every((id) => isDown(findEnemy(combat, id)));
  return aliveEnemies(combat).length === 0;
}

function learn(state: GameState, monsterId: string, fact: string): boolean {
  const known = (state.bestiary[monsterId] ??= []);
  if (known.includes(fact)) return false;
  known.push(fact);
  return true;
}

function spendMp(state: GameState, cost: number): void {
  if (state.character.mp < cost) throw new Error('PM insuficientes.');
  state.character.mp -= cost;
}

/** Ação do herói. Depois dela (exceto ações livres), os inimigos agem até a vez do herói. */
export function heroAction(
  action: PlayerAction,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): CombatStatus {
  const combat = requireCombat(state);

  // Ações livres: não gastam o turno.
  if (action.type === 'examine') {
    examine(findEnemy(combat, action.targetId), state, rng, events);
    return 'ongoing';
  }
  if (action.type === 'setElement') {
    const allowed = heroSpells(state.character).some((s) => s.elements.includes(action.element));
    if (!allowed) throw new Error('Elemento indisponível.');
    combat.spellElement = action.element;
    events.push({
      type: 'narration',
      text: `Suas magias agora usam ${DAMAGE_TYPE_NAMES[action.element]}.`,
    });
    return 'ongoing';
  }

  combat.heroDefending = false;

  switch (action.type) {
    case 'attack': {
      const target = findEnemy(combat, action.targetId);
      if (isDown(target)) throw new Error('Alvo já derrotado.');
      if (action.weapon === 'melee' && target.distance !== 'perto') {
        throw new Error('Alvo longe demais para ataque corpo a corpo.');
      }
      let technique: Technique | null = null;
      if (action.technique) {
        technique = heroTechniques(state.character).find((t) => t.id === action.technique) ?? null;
        if (!technique) throw new Error('Você não conhece essa técnica.');
        if (!techniqueFits(technique, action.weapon)) {
          throw new Error('Essa técnica não serve para esta arma.');
        }
        spendMp(state, technique.action.cost);
      }
      weaponAttack(target, action.weapon, technique, state, rng, events);
      break;
    }
    case 'cast':
      castSpell(action.spellId, action.targetId, state, rng, events);
      break;
    case 'usePower':
      usePower(action.powerId, state, rng, events);
      break;
    case 'approach': {
      const target = findEnemy(combat, action.targetId);
      target.distance = 'perto';
      events.push({ type: 'narration', text: `Você avança até ${label(target)}.` });
      break;
    }
    case 'retreat':
      for (const e of aliveEnemies(combat)) e.distance = 'longe';
      if (powerEffects(state.character, 'freeRetreat').length > 0) {
        events.push({ type: 'narration', text: 'Você recua num salto e ainda tem tempo de agir.' });
        return 'ongoing';
      }
      events.push({ type: 'narration', text: 'Você recua e abre distância.' });
      break;
    case 'defend':
      combat.heroDefending = true;
      events.push({
        type: 'narration',
        text: `Você se protege (+${defendBonus(state.character)} na Defesa até seu próximo turno).`,
      });
      break;
    case 'flee':
      if (tryFlee(state, rng, events)) return 'fled';
      break;
    case 'useItem':
      useItem(state, action.itemId, rng, events);
      if (state.status === 'dead') return 'dead';
      break;
    case 'equip':
    case 'unequip':
    case 'drop':
      throw new Error('Não dá para mexer no equipamento durante o combate.');
    case 'choose':
      throw new Error('Escolhas de cena não valem durante o combate.');
  }

  if (victoryReached(combat)) return 'victory';

  const heroIndex = combat.order.indexOf('hero');
  const status = runEnemyTurns(state, rng, events, heroIndex + 1, combat.order.length);
  if (status !== 'ongoing') return status;
  combat.round += 1;
  return runEnemyTurns(state, rng, events, 0, heroIndex);
}

interface HeroHit {
  target: Combatant;
  /** "a espada longa", "um raio arcano de fogo". */
  weaponLabel: string;
  natural: number;
  bonus: number;
  critRange: number;
  critMultiplier: number;
  damageDice: string;
  damageBonus: number;
  /** Dano extra que não multiplica no crítico (Ataque Furtivo). */
  extraDice: string | null;
  damageType: DamageType;
  notes: string[];
  /** Acerta sem depender da rolagem (Seta Infalível). */
  autoHit?: boolean;
}

/** Resolve um ataque do herói (arma ou magia): acerto, dano, descobertas e derrota do alvo. */
function resolveHeroHit(
  hitInfo: HeroHit,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): boolean {
  const { target, natural, bonus } = hitInfo;
  const monster = requireMonster(target.monsterId);
  const total = natural + bonus;
  const hit =
    hitInfo.autoHit === true || (natural !== 1 && (natural === 20 || total >= monster.defense));
  const crit = hit && natural >= hitInfo.critRange;

  let damage = 0;
  let resisted = false;
  let weak = false;
  if (hit) {
    let raw = rollDamage(
      hitInfo.damageDice,
      hitInfo.damageBonus,
      crit ? hitInfo.critMultiplier : 1,
      rng,
    );
    if (hitInfo.extraDice) raw += roll(hitInfo.extraDice, rng).total;
    ({ amount: damage, resisted, weak } = adjustDamage(monster, raw, hitInfo.damageType));
    target.hp = Math.max(0, target.hp - damage);
  }

  events.push({
    type: 'attack',
    attacker: 'Você',
    target: label(target),
    weapon: hitInfo.weaponLabel,
    byHero: true,
    natural,
    bonus,
    total,
    defense: monster.defense,
    hit,
    crit,
    damage,
    damageType: hitInfo.damageType,
    notes: hitInfo.notes,
    targetHp: target.hp,
    targetMaxHp: target.maxHp,
  });

  const typeName = DAMAGE_TYPE_NAMES[hitInfo.damageType];
  if (hit && resisted && learn(state, monster.id, `resiste:${hitInfo.damageType}`)) {
    events.push({
      type: 'discovery',
      text: `${capitalize(label(target))} parece resistir a ${typeName}.`,
    });
  }
  if (hit && weak && learn(state, monster.id, `fraco:${hitInfo.damageType}`)) {
    events.push({
      type: 'discovery',
      text: `${capitalize(label(target))} é vulnerável a ${typeName}!`,
    });
  }
  if (isDown(target)) {
    state.stats.enemiesDefeated += 1;
    events.push({ type: 'enemyDown', name: label(target) });
  }
  return hit;
}

/**
 * O Ataque Furtivo vale contra quem ainda não agiu nesta rodada (é mais lento que o herói
 * na iniciativa, ou é o primeiro turno dele) ou está longe.
 */
export function sneakApplies(state: GameState, target: Combatant): boolean {
  if (!sneakDice(state.character)) return false;
  if (target.distance === 'longe' || !target.hasActed) return true;
  const order = requireCombat(state).order;
  return order.indexOf('hero') < order.indexOf(target.id);
}

function weaponAttack(
  target: Combatant,
  kind: 'melee' | 'ranged',
  technique: Technique | null,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): void {
  const combat = requireCombat(state);
  const hero = state.character;
  const weapon = heroWeapon(hero, kind);
  if (!weapon) throw new Error('Nenhuma arma à distância equipada.');
  const engaged = aliveEnemies(combat).some((e) => e.distance === 'perto');
  const penalty = kind === 'ranged' && engaged ? RANGED_IN_MELEE_PENALTY : 0;
  const sneak = sneakApplies(state, target) ? sneakDice(hero) : null;
  const notes: string[] = [];
  if (technique) notes.push(`${technique.name.toLowerCase()}, ${technique.action.cost} PM`);
  if (sneak) notes.push('furtivo');
  const extraDice = [technique?.action.extraDice, sneak].filter(Boolean).join('+') || null;

  const hit = resolveHeroHit(
    {
      target,
      weaponLabel: `${weapon.article} ${weapon.name}`,
      natural: d20(rng),
      bonus: heroAttackBonus(hero, weapon) - penalty + (technique?.action.attackBonus ?? 0),
      critRange: weapon.critRange,
      critMultiplier: weapon.critMultiplier,
      damageDice: weapon.damage,
      damageBonus: heroDamageBonus(hero, weapon),
      extraDice,
      damageType: weapon.damageType,
      notes,
    },
    state,
    rng,
    events,
  );
  if (hit && technique?.action.stun && !isDown(target)) {
    target.stunned = true;
    events.push({
      type: 'narration',
      text: `${capitalize(label(target))} cambaleia, atordoado, e vai perder o próximo turno.`,
    });
  }
}

function castSpell(
  spellId: string,
  targetId: string | undefined,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
): void {
  const combat = requireCombat(state);
  const spell = heroSpells(state.character).find((s) => s.id === spellId);
  if (!spell) throw new Error('Você não conhece essa magia.');
  const targets = spell.area
    ? aliveEnemies(combat)
    : [findEnemy(combat, targetId ?? '')].filter((t) => !isDown(t));
  if (targets.length === 0) throw new Error('Alvo já derrotado.');
  const element = spell.elements.includes(combat.spellElement)
    ? combat.spellElement
    : spell.elements[0]!;
  spendMp(state, spell.cost);

  for (const target of targets) {
    resolveHeroHit(
      {
        target,
        weaponLabel: `${spell.article} ${spell.name}${
          spell.elements.length > 1 ? ` de ${DAMAGE_TYPE_NAMES[element]}` : ''
        }`,
        natural: d20(rng),
        bonus: spellAttackBonus(state.character, spell),
        critRange: 20,
        critMultiplier: 2,
        damageDice: spell.damage,
        damageBonus: spellDamageBonus(state.character),
        extraDice: null,
        damageType: element,
        notes: [`${spell.cost} PM`],
        ...(spell.autoHit ? { autoHit: true } : {}),
      },
      state,
      rng,
      events,
    );
  }
}

/** Poder ativo sem alvo: cura ou proteção. */
function usePower(powerId: string, state: GameState, rng: Rng, events: GameEvent[]): void {
  const combat = requireCombat(state);
  const hero = state.character;
  const power = heroPowers(hero).find((p) => p.id === powerId);
  const action = power?.action;
  if (!power || !action || action.kind === 'technique') {
    throw new Error('Você não conhece esse poder.');
  }
  spendMp(state, action.cost);
  if (action.kind === 'heal') {
    const max = maxHp(hero);
    const rolled = roll(action.dice, rng).total + (action.perLevel ?? 0) * hero.level;
    const amount = Math.min(Math.max(0, rolled), max - hero.hp);
    hero.hp += amount;
    events.push({ type: 'narration', text: `${power.name} (${action.cost} PM).` });
    events.push({ type: 'heal', amount, hp: hero.hp, maxHp: max });
    return;
  }
  if (combat.heroWard >= action.defense) throw new Error('A proteção já está ativa.');
  combat.heroWard = action.defense;
  events.push({
    type: 'narration',
    text: `${power.name} (${action.cost} PM): +${action.defense} na Defesa até o fim do combate.`,
  });
}

function examine(target: Combatant, state: GameState, rng: Rng, events: GameEvent[]): void {
  const combat = requireCombat(state);
  if (combat.examined.includes(target.id)) throw new Error('Inimigo já examinado.');
  combat.examined.push(target.id);
  const monster = requireMonster(target.monsterId);
  const { skill, dc } = monster.knowledge;
  const natural = d20(rng);
  const bonus = skillBonus(state.character, skill);
  const success = natural + bonus >= dc;
  events.push({ type: 'check', skill, natural, bonus, total: natural + bonus, dc, success });
  if (!success) {
    events.push({ type: 'narration', text: `Você não descobre nada útil sobre ${label(target)}.` });
    return;
  }
  const facts = [
    ...Object.keys(monster.resistances ?? {}).map((t) => `resiste:${t}`),
    ...(monster.weaknesses ?? []).map((t) => `fraco:${t}`),
  ];
  for (const fact of [...facts, KNOWN_FACT]) learn(state, monster.id, fact);
  events.push({ type: 'narration', text: `${monster.description} ${describeKnowledge(monster)}` });
}

export function describeKnowledge(monster: Monster): string {
  const resist = Object.keys(monster.resistances ?? {}) as DamageType[];
  const weak = monster.weaknesses ?? [];
  const parts = [`Defesa ${monster.defense}, ${monster.hp} PV.`];
  if (weak.length) parts.push(`Vulnerável a ${weak.map((t) => DAMAGE_TYPE_NAMES[t]).join(', ')}.`);
  if (resist.length) {
    parts.push(`Resiste a ${resist.map((t) => DAMAGE_TYPE_NAMES[t]).join(', ')}.`);
  }
  if (!weak.length && !resist.length) parts.push('Sem fraquezas ou resistências.');
  return parts.join(' ');
}

/**
 * Fugir: teste resistido. Herói: maior entre Atletismo e Acrobacia (+5 se ninguém está perto).
 * Inimigos: d20 + a maior iniciativa entre eles.
 */
function tryFlee(state: GameState, rng: Rng, events: GameEvent[]): boolean {
  const combat = requireCombat(state);
  const alive = aliveEnemies(combat);
  const skill =
    skillBonus(state.character, 'atletismo') >= skillBonus(state.character, 'acrobacia')
      ? 'atletismo'
      : 'acrobacia';
  const freeBonus = alive.every((e) => e.distance === 'longe') ? 5 : 0;
  const natural = d20(rng);
  const bonus = skillBonus(state.character, skill) + freeBonus;
  const dc = d20(rng) + Math.max(...alive.map((e) => requireMonster(e.monsterId).initiative));
  const success = natural + bonus >= dc;
  events.push({ type: 'check', skill, natural, bonus, total: natural + bonus, dc, success });
  if (!success) events.push({ type: 'narration', text: 'Você tenta fugir, mas não consegue.' });
  return success;
}

function runEnemyTurns(
  state: GameState,
  rng: Rng,
  events: GameEvent[],
  from: number,
  to: number,
): CombatStatus {
  const combat = requireCombat(state);
  for (let i = from; i < to; i++) {
    const id = combat.order[i];
    if (!id || id === 'hero') continue;
    const enemy = findEnemy(combat, id);
    if (isDown(enemy)) continue;
    if (enemy.stunned) {
      enemy.stunned = false;
      enemy.hasActed = true;
      events.push({ type: 'narration', text: `${capitalize(label(enemy))} ainda está atordoado.` });
      continue;
    }
    const rescues = state.stats.rescues;
    enemyTurn(enemy, state, rng, events);
    enemy.hasActed = true;
    if (state.status === 'dead') return 'dead';
    if (state.stats.rescues > rescues) return 'rescued';
  }
  return 'ongoing';
}

/** IA simples: ataca corpo a corpo se estiver perto; senão atira se puder; senão se aproxima. */
function enemyTurn(enemy: Combatant, state: GameState, rng: Rng, events: GameEvent[]): void {
  const monster = requireMonster(enemy.monsterId);
  const melee = monster.attacks.find((a) => a.kind === 'melee');
  const ranged = monster.attacks.find((a) => a.kind === 'ranged');

  const attack = enemy.distance === 'perto' ? (melee ?? ranged) : ranged;
  if (!attack) {
    enemy.distance = 'perto';
    events.push({ type: 'narration', text: `${capitalize(label(enemy))} avança até você.` });
    return;
  }

  const hero = state.character;
  const penalty =
    attack.kind === 'ranged' && enemy.distance === 'perto' ? RANGED_IN_MELEE_PENALTY : 0;
  const natural = d20(rng);
  const bonus = attack.bonus - penalty + rulesOf(state).enemyAttack;
  const total = natural + bonus;
  const heroDef = heroDefense(state);
  const hit = natural !== 1 && (natural === 20 || total >= heroDef);
  const crit = hit && natural === 20;
  const damage = hit ? rollDamage(attack.damage, rulesOf(state).enemyDamage, crit ? 2 : 1, rng) : 0;
  if (hit) hero.hp = Math.max(0, hero.hp - damage);

  events.push({
    type: 'attack',
    attacker: capitalize(label(enemy)),
    target: 'você',
    weapon: attack.name,
    byHero: false,
    natural,
    bonus,
    total,
    defense: heroDef,
    hit,
    crit,
    damage,
    damageType: attack.damageType,
    notes: [],
    targetHp: hero.hp,
    targetMaxHp: maxHp(hero),
  });

  if (hero.hp === 0) heroFalls(state, label(enemy), events);
}
