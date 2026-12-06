import { skillBonus } from '../character/derive';
import type { SkillId } from '../character/skills';
import type { Character } from '../character/types';
import { skillCheck } from '../core/checks';
import { Rng, createRngState } from '../core/rng';
import { getAdventure, getScene } from '../content/scenes';
import { evaluateAll } from '../scenes/conditions';
import { applyEffects } from '../scenes/effects';
import type { Choice, Scene, SceneLookup } from '../scenes/types';
import type { GameEvent } from './events';
import { SAVE_VERSION, type GameState, type PlayerAction } from './state';

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}

export class InvalidActionError extends Error {
  override name = 'InvalidActionError';
}

/** O que a UI precisa para mostrar uma escolha. */
export interface ChoiceView {
  id: string;
  label: string;
  /** Desabilitada (aparece só por ter `lockedLabel`). */
  locked: boolean;
  check: { skill: SkillId; dc: number; bonus: number } | null;
}

/** O estado é JSON puro, então copiar via JSON é seguro e simples. */
const deepCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function requireScene(id: string, lookup: SceneLookup): Scene {
  const scene = lookup(id);
  if (!scene) throw new Error(`Cena desconhecida: ${id}`);
  return scene;
}

export function sceneText(scene: Scene, state: GameState): string {
  if (typeof scene.text === 'string') return scene.text;
  const variant = scene.text.find((v) => evaluateAll(v.when, state));
  return variant?.text ?? '';
}

function enterScene(
  sceneId: string,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
  lookup: SceneLookup,
): void {
  const scene = requireScene(sceneId, lookup);
  state.sceneId = sceneId;
  state.sceneVisits[sceneId] = (state.sceneVisits[sceneId] ?? 0) + 1;
  const text = sceneText(scene, state);
  if (text) events.push({ type: 'narration', text });
  applyEffects(scene.onEnter, state, rng, events);
}

/** Começa uma aventura nova com um herói recém-criado. */
export function newGame(
  character: Character,
  seed: number | string,
  adventureId = 'cripta-do-moinho',
  lookup: SceneLookup = getScene,
  startSceneId?: string,
): StepResult {
  const start = startSceneId ?? getAdventure(adventureId)?.startSceneId;
  if (!start) throw new Error(`Aventura desconhecida: ${adventureId}`);

  const state: GameState = {
    version: SAVE_VERSION,
    character: deepCopy(character),
    rng: createRngState(seed),
    adventureId,
    sceneId: start,
    sceneVisits: {},
    flags: {},
    usedChoices: [],
    xp: 0,
    gold: 0,
    status: 'playing',
    result: null,
    turn: 0,
  };
  const rng = new Rng(state.rng);
  const events: GameEvent[] = [];
  enterScene(start, state, rng, events, lookup);
  state.rng = rng.state;
  return { state, events };
}

const choiceKey = (sceneId: string, choiceId: string) => `${sceneId}/${choiceId}`;

function isVisible(choice: Choice, state: GameState): boolean {
  if (choice.once && state.usedChoices.includes(choiceKey(state.sceneId, choice.id))) return false;
  return evaluateAll(choice.requires, state) || choice.lockedLabel !== undefined;
}

/** Escolhas que a UI deve mostrar na cena atual. */
export function availableChoices(state: GameState, lookup: SceneLookup = getScene): ChoiceView[] {
  if (state.status !== 'playing') return [];
  const scene = requireScene(state.sceneId, lookup);
  return scene.choices
    .filter((choice) => isVisible(choice, state))
    .map((choice) => {
      const locked = !evaluateAll(choice.requires, state);
      return {
        id: choice.id,
        label: locked ? (choice.lockedLabel ?? choice.label) : choice.label,
        locked,
        check: choice.check
          ? { ...choice.check, bonus: skillBonus(state.character, choice.check.skill) }
          : null,
      };
    });
}

/** Aplica uma ação do jogador e devolve o novo estado + o que aconteceu. Não altera `state`. */
export function step(
  state: GameState,
  action: PlayerAction,
  lookup: SceneLookup = getScene,
): StepResult {
  if (state.status !== 'playing') {
    throw new InvalidActionError('A jornada já terminou.');
  }
  const next = deepCopy(state);
  const rng = new Rng(next.rng);
  const events: GameEvent[] = [];

  switch (action.type) {
    case 'choose': {
      const scene = requireScene(next.sceneId, lookup);
      const choice = scene.choices.find((c) => c.id === action.choiceId);
      if (!choice || !isVisible(choice, next) || !evaluateAll(choice.requires, next)) {
        throw new InvalidActionError(`Escolha indisponível: ${action.choiceId}`);
      }
      if (choice.once) next.usedChoices.push(choiceKey(scene.id, choice.id));

      let outcome = choice.success;
      if (choice.check) {
        const r = skillCheck(next.character, choice.check.skill, rng, choice.check.dc);
        events.push({
          type: 'check',
          skill: r.skill,
          natural: r.natural,
          bonus: r.bonus,
          total: r.total,
          dc: choice.check.dc,
          success: r.success === true,
        });
        if (!r.success) outcome = choice.failure ?? choice.success;
      }

      if (outcome.text) events.push({ type: 'narration', text: outcome.text });
      applyEffects(outcome.effects, next, rng, events);
      if (next.status === 'playing' && outcome.next) {
        enterScene(outcome.next, next, rng, events, lookup);
      }
      break;
    }
  }

  next.turn += 1;
  next.rng = rng.state;
  return { state: next, events };
}
