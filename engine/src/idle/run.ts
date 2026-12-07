/**
 * Roda o idle em lote: o progresso offline ("enquanto você estava fora") e os simuladores.
 *
 * No modo seguro (offline), o herói nunca morre: o lote guarda o último estado fora de combate
 * e, se uma ação levaria à morte, volta para ele e para ali, esperando o jogador.
 */
import { getItem } from '../content/items';
import { itemLabel } from '../items/inventory';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import { step } from '../game/step';
import { idleDecision, PAUSE_TEXT } from './policy';
import type { IdlePauseReason, IdleSettings } from './types';

/** Teto do progresso offline. */
export const OFFLINE_MAX_HOURS = 8;
/** Uma ação offline a cada tantos segundos fora (8 h → 1920 ações). Mais lento que o idle na tela. */
export const OFFLINE_SECONDS_PER_ACTION = 15;

/** Quantas ações offline cabem em `elapsedMs` (com o teto de horas). */
export function offlineActions(elapsedMs: number): number {
  const capped = Math.min(Math.max(0, elapsedMs), OFFLINE_MAX_HOURS * 3600_000);
  return Math.floor(capped / (OFFLINE_SECONDS_PER_ACTION * 1000));
}

/** Mesma escolha, na mesma cena, tantas vezes seguidas fora de combate: o idle está preso. */
export const IDLE_MAX_REPEATS = 25;

/** Detecta o idle repetindo a mesma escolha sem sair do lugar (proteção contra laços). */
export class RepeatGuard {
  private last = '';
  private count = 0;

  /** Registra a decisão; true se já passou do limite. */
  stuck(state: GameState, label: string): boolean {
    if (state.combat) {
      this.count = 0;
      return false;
    }
    const key = `${state.sceneId}|${label}`;
    this.count = key === this.last ? this.count + 1 : 1;
    this.last = key;
    return this.count > IDLE_MAX_REPEATS;
  }
}

export interface IdleRunOptions {
  maxActions: number;
  /** Nunca deixa o herói morrer (volta ao último estado fora de combate e para). */
  safe: boolean;
}

export interface IdleRunResult {
  state: GameState;
  /** Eventos das ações mantidas (as desfeitas pelo modo seguro ficam de fora). */
  events: GameEvent[];
  actions: number;
  /** Por que parou antes do limite, ou null se usou todas as ações. */
  stop: { reason: IdlePauseReason; text: string } | null;
}

export function runIdle(
  start: GameState,
  settings: IdleSettings,
  options: IdleRunOptions,
): IdleRunResult {
  let state = start;
  let checkpoint = { state, events: 0, actions: 0 };
  const events: GameEvent[] = [];
  let actions = 0;
  const guard = new RepeatGuard();
  while (actions < options.maxActions) {
    const decision = idleDecision(state, settings);
    if (decision.kind === 'pause') {
      return { state, events, actions, stop: { reason: decision.reason, text: decision.text } };
    }
    if (guard.stuck(state, decision.label)) {
      return { state, events, actions, stop: { reason: 'travado', text: PAUSE_TEXT.travado } };
    }
    const result = step(state, decision.action);
    actions++;
    if (options.safe && result.state.status === 'dead') {
      events.length = checkpoint.events;
      return {
        state: checkpoint.state,
        events,
        actions: checkpoint.actions,
        stop: { reason: 'perigo', text: PAUSE_TEXT.perigo },
      };
    }
    events.push(...result.events);
    state = result.state;
    if (!state.combat) checkpoint = { state, events: events.length, actions };
  }
  return { state, events, actions, stop: null };
}

/** O que mudou entre dois momentos da jornada, para o resumo "enquanto você estava fora". */
export interface IdleReport {
  actions: number;
  xp: number;
  gold: number;
  levels: number;
  enemies: number;
  quests: number;
  expeditions: number;
  /** Itens que entraram na mochila (saldo positivo), como texto: "2 poções de cura". */
  items: string[];
  stop: IdleRunResult['stop'];
}

function bag(state: GameState): Map<string, number> {
  const counts = new Map<string, number>();
  for (const s of state.character.inventory)
    counts.set(s.itemId, (counts.get(s.itemId) ?? 0) + s.qty);
  return counts;
}

export function idleReport(before: GameState, run: IdleRunResult): IdleReport {
  const after = run.state;
  const had = bag(before);
  const items: string[] = [];
  for (const [itemId, qty] of bag(after)) {
    const gained = qty - (had.get(itemId) ?? 0);
    const item = getItem(itemId);
    if (gained > 0 && item) items.push(itemLabel(item, gained));
  }
  return {
    actions: run.actions,
    xp: after.xp - before.xp,
    gold: after.gold - before.gold,
    levels: after.character.level - before.character.level,
    enemies: after.stats.enemiesDefeated - before.stats.enemiesDefeated,
    quests: (after.world?.questsDone ?? 0) - (before.world?.questsDone ?? 0),
    expeditions: (after.world?.expeditions ?? 0) - (before.world?.expeditions ?? 0),
    items,
    stop: run.stop,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "2 h 05 min", "12 min", "menos de 1 min". */
export function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'menos de 1 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

/** Linhas do resumo, em português, para a tela de retorno e o log. */
export function describeIdleReport(report: IdleReport): string[] {
  const lines: string[] = [];
  if (report.actions === 0) {
    lines.push('O herói não chegou a fazer nada.');
  } else {
    const gains = [`+${report.xp} XP`];
    if (report.gold !== 0) gains.push(`${report.gold > 0 ? '+' : ''}${report.gold} PO`);
    lines.push(`${plural(report.actions, 'ação', 'ações')}: ${gains.join(', ')}.`);
  }
  if (report.levels > 0) lines.push(`Subiu ${plural(report.levels, 'nível', 'níveis')}.`);
  if (report.enemies > 0)
    lines.push(`${plural(report.enemies, 'inimigo derrotado', 'inimigos derrotados')}.`);
  if (report.expeditions > 0)
    lines.push(`${plural(report.expeditions, 'expedição', 'expedições')}.`);
  if (report.quests > 0)
    lines.push(`${plural(report.quests, 'missão entregue', 'missões entregues')}.`);
  if (report.items.length > 0) lines.push(`Na mochila: ${report.items.join(', ')}.`);
  if (report.stop && report.stop.reason !== 'fim') lines.push(report.stop.text);
  return lines;
}
