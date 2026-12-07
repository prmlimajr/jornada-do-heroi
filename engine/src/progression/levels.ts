import {
  ATTRIBUTE_INFO,
  ATTRIBUTES,
  formatModifier,
  type AttributeId,
} from '../character/attributes';
import { finalAttributes, maxHp, maxMp } from '../character/derive';
import type { Character } from '../character/types';
import type { Rng } from '../core/rng';
import { getClass } from '../content/classes';
import { POWERS, requirePower } from '../content/powers';
import type { ActionView } from '../combat/actions';
import type { GameEvent } from '../game/events';
import type { GameState, PendingChoice, PlayerAction } from '../game/state';
import { hasPower, heroPowerIds } from '../powers/powers';
import type { Power } from '../powers/types';

export const MAX_LEVEL = 20;

/**
 * XP total para chegar a cada nível: XP_TABLE[n - 1] é o do nível n. Fórmula 25 × n × (n − 1):
 * 0, 50, 150, 300, 500, 750... até 9500 no nível 20. Cada nível pede 50 × (nível atual) a mais.
 */
export const XP_TABLE: readonly number[] = Array.from(
  { length: MAX_LEVEL },
  (_, i) => 25 * (i + 1) * i,
);

/** Níveis que dão +1 em um atributo. */
export const ATTRIBUTE_LEVEL_EVERY = 4;

/** Quantos poderes são oferecidos a cada nível. */
export const POWER_OPTIONS = 3;

/** XP para chegar ao nível, ou null se passa do máximo. */
export function xpForLevel(level: number): number | null {
  if (level > MAX_LEVEL) return null;
  return XP_TABLE[level - 1] ?? null;
}

/** O poder pode ser escolhido agora (classe, nível, pré-requisitos, ainda não tem)? */
export function canTakePower(c: Character, power: Power): boolean {
  if (power.source !== 'geral' && power.source !== c.classId) return false;
  if (hasPower(c, power.id)) return false;
  // Poderes que a classe ganha sozinha não entram na escolha.
  if (getClass(c.classId)?.features.some((f) => f.powerId === power.id)) return false;
  const req = power.requires;
  if (!req) return true;
  if (req.level !== undefined && c.level < req.level) return false;
  if (req.powers?.some((id) => !hasPower(c, id))) return false;
  if (req.attribute && finalAttributes(c)[req.attribute.id] < req.attribute.min) return false;
  return true;
}

export function eligiblePowers(c: Character): Power[] {
  return POWERS.filter((p) => canTakePower(c, p));
}

/** Aplica uma mudança no personagem e ajusta PV e PM atuais pelo que os máximos subiram. */
function withMaxChange(state: GameState, change: () => void): { hp: number; mp: number } {
  const c = state.character;
  const before = { hp: maxHp(c), mp: maxMp(c) };
  change();
  const gained = { hp: maxHp(c) - before.hp, mp: maxMp(c) - before.mp };
  c.hp = Math.max(1, Math.min(maxHp(c), c.hp + gained.hp));
  c.mp = Math.max(0, Math.min(maxMp(c), c.mp + gained.mp));
  return gained;
}

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * Sobe um nível se o XP permitir. O nível, os PV e os PM sobem na hora; as escolhas (atributo
 * e poder) ficam em `pendingChoices` até o jogador decidir. Só fora de combate, um nível por vez.
 */
export function checkLevelUp(state: GameState, rng: Rng, events: GameEvent[]): void {
  if (state.combat || state.status !== 'playing' || state.pendingChoices.length > 0) return;
  const c = state.character;
  const needed = xpForLevel(c.level + 1);
  if (needed === null || state.xp < needed) return;

  const before = heroPowerIds(c);
  const gained = withMaxChange(state, () => {
    c.level += 1;
  });
  events.push({ type: 'levelUp', level: c.level, hp: gained.hp, mp: gained.mp });
  for (const id of heroPowerIds(c).filter((id) => !before.includes(id))) {
    events.push({ type: 'power', name: requirePower(id).name });
  }

  if (c.level % ATTRIBUTE_LEVEL_EVERY === 0) {
    state.pendingChoices.push({ kind: 'attribute', level: c.level });
  }
  const options = shuffled(eligiblePowers(c), rng)
    .slice(0, POWER_OPTIONS)
    .map((p) => p.id);
  if (options.length > 0) state.pendingChoices.push({ kind: 'power', level: c.level, options });
}

export type LevelUpAction = Extract<PlayerAction, { type: 'choosePower' | 'raiseAttribute' }>;

export function isLevelUpAction(action: PlayerAction): action is LevelUpAction {
  return action.type === 'choosePower' || action.type === 'raiseAttribute';
}

/** Resolve a escolha pendente da vez. Lança Error se a ação não corresponde a ela. */
export function resolveLevelUp(state: GameState, action: LevelUpAction, events: GameEvent[]): void {
  const pending: PendingChoice | undefined = state.pendingChoices[0];
  if (!pending) throw new Error('Não há escolha de nível pendente.');
  const c = state.character;
  if (action.type === 'choosePower') {
    if (pending.kind !== 'power' || !pending.options.includes(action.powerId)) {
      throw new Error('Poder indisponível.');
    }
    withMaxChange(state, () => c.powers.push(action.powerId));
    events.push({ type: 'power', name: requirePower(action.powerId).name });
  } else {
    if (pending.kind !== 'attribute') throw new Error('Não é hora de aumentar atributo.');
    if (!ATTRIBUTES.includes(action.attribute)) throw new Error('Atributo inválido.');
    withMaxChange(state, () => {
      c.baseAttributes[action.attribute] += 1;
    });
    events.push({
      type: 'narration',
      text: `${ATTRIBUTE_INFO[action.attribute].name} agora é ${formatModifier(finalAttributes(c)[action.attribute])}.`,
    });
  }
  state.pendingChoices.shift();
}

/** Opções da escolha pendente da vez, como ações para a UI. */
export function levelUpActions(state: GameState): ActionView[] {
  const pending = state.pendingChoices[0];
  if (!pending || state.status !== 'playing') return [];
  if (pending.kind === 'attribute') {
    const attrs = finalAttributes(state.character);
    return ATTRIBUTES.map((id: AttributeId) => ({
      id: `levelup:attr:${id}`,
      label: `+1 em ${ATTRIBUTE_INFO[id].name}`,
      detail: `${formatModifier(attrs[id])} → ${formatModifier(attrs[id] + 1)}`,
      locked: false,
      action: { type: 'raiseAttribute', attribute: id },
    }));
  }
  return pending.options.map((id) => {
    const power = requirePower(id);
    return {
      id: `levelup:power:${id}`,
      label: power.name,
      detail: power.description,
      locked: false,
      action: { type: 'choosePower', powerId: id },
    };
  });
}
