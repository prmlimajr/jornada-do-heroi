import { skillBonus } from '../character/derive';
import type { SkillId } from '../character/skills';
import type { Character } from '../character/types';
import { skillCheck } from '../core/checks';
import { Rng, createRngState } from '../core/rng';
import { getAdventure, getScene } from '../content/scenes';
import { evaluateAll } from '../scenes/conditions';
import { applyEffects } from '../scenes/effects';
import type { Choice, Outcome, Scene, SceneLookup, TextVariant } from '../scenes/types';
import { startDungeon } from '../world/dungeon/enter';
import { cityId, cityScene } from '../world/city';
import { countKills, updateQuests } from '../world/quests';
import { leaveDungeon, startTravel } from '../world/travel';
import { START_REGION, getRegion } from '../content/world/regions';
import { heroAction, requireMonster, startCombat, type CombatStatus } from '../combat/combat';
import { combatActions, type ActionView } from '../combat/actions';
import { formatModifier } from '../character/attributes';
import { inventoryActions } from '../items/actions';
import { combatLoot } from '../items/loot';
import { isItemAction, itemAction } from '../items/use';
import {
  checkLevelUp,
  isLevelUpAction,
  levelUpActions,
  resolveLevelUp,
} from '../progression/levels';
import { SKILLS } from '../character/skills';
import type { GameEvent } from './events';
import { SAVE_VERSION, type GameState, type PlayerAction } from './state';
import { defaultIdleSettings, type IdleSettings } from '../idle/types';
import { scaledGold, type Difficulty } from '../meta/difficulty';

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

/**
 * Procura a cena na masmorra gerada, no evento de estrada e na cidade (lidos na hora, pois o
 * estado muda durante o `step`), e só então no conteúdo fixo.
 */
function withWorld(state: GameState, lookup: SceneLookup): SceneLookup {
  return (id) =>
    state.dungeon?.scenes[id] ??
    state.world?.road?.scenes[id] ??
    cityScene(id, state) ??
    lookup(id);
}

/** A cena com esse id, onde quer que ela esteja (masmorra, estrada, cidade ou conteúdo fixo). */
export function findScene(state: GameState, id: string, lookup: SceneLookup = getScene) {
  return withWorld(state, lookup)(id);
}

function requireScene(id: string, lookup: SceneLookup): Scene {
  const scene = lookup(id);
  if (!scene) throw new Error(`Cena desconhecida: ${id}`);
  return scene;
}

function pickText(text: string | TextVariant[], state: GameState): string {
  if (typeof text === 'string') return text;
  return text.find((v) => evaluateAll(v.when, state))?.text ?? '';
}

export function sceneText(scene: Scene, state: GameState): string {
  return pickText(scene.text, state);
}

/** Nome da aventura atual: o da masmorra gerada, ou a cidade e a região, no mundo. */
export function adventureTitle(state: GameState): string {
  if (state.dungeon) return state.dungeon.name;
  const region = state.world && getRegion(state.world.regionId);
  if (region) return `${region.city.name}, ${region.name}`;
  return getAdventure(state.adventureId)?.name ?? state.adventureId;
}

function enterScene(
  sceneId: string,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
  lookup: SceneLookup,
): void {
  const scene = requireScene(sceneId, lookup);
  // Saiu da masmorra ou da estrada (voltou à cidade): descarta o que era delas.
  if (state.dungeon && !state.dungeon.scenes[sceneId]) leaveDungeon(state);
  if (state.world?.road && !state.world.road.scenes[sceneId]) state.world.road = null;
  state.sceneId = sceneId;
  state.sceneVisits[sceneId] = (state.sceneVisits[sceneId] ?? 0) + 1;
  const text = sceneText(scene, state);
  if (text) events.push({ type: 'narration', text });
  applyEffects(scene.onEnter, state, rng, events);
}

/** Ouro no bolso ao começar a jornada pelo mundo (para a primeira cura ou poção). */
export const WORLD_STARTING_GOLD = 20;

/** Começa uma aventura nova com um herói recém-criado. */
export interface NewGameOptions {
  difficulty?: Difficulty;
}

export function newGame(
  character: Character,
  seed: number | string,
  adventureId = 'cripta-do-moinho',
  lookup: SceneLookup = getScene,
  startSceneId?: string,
  options: NewGameOptions = {},
): StepResult {
  const adventure = getAdventure(adventureId);
  if (!startSceneId && !adventure) throw new Error(`Aventura desconhecida: ${adventureId}`);

  const state: GameState = {
    version: SAVE_VERSION,
    character: deepCopy(character),
    rng: createRngState(seed),
    adventureId,
    sceneId: startSceneId ?? adventure?.startSceneId ?? '',
    sceneVisits: {},
    flags: {},
    usedChoices: [],
    xp: 0,
    gold: 0,
    status: 'playing',
    result: null,
    turn: 0,
    combat: null,
    bestiary: {},
    stats: { enemiesDefeated: 0, combatsWon: 0, deathCause: null, bossesDefeated: 0, rescues: 0 },
    pendingChoices: [],
    dungeon: null,
    world: null,
    idle: defaultIdleSettings(),
    difficulty: options.difficulty ?? 'normal',
  };
  const rng = new Rng(state.rng);
  const events: GameEvent[] = [];
  let start = state.sceneId;
  if (!startSceneId && adventure?.world) {
    state.world = {
      regionId: START_REGION,
      visited: [],
      inCity: false,
      quests: [],
      offers: [],
      nextQuest: 1,
      expeditions: 0,
      questsDone: 0,
      road: null,
    };
    start = cityId(START_REGION);
    state.gold = scaledGold(state, WORLD_STARTING_GOLD);
  } else if (!startSceneId && adventure?.procedural) {
    start = startDungeon(state, rng, adventure.procedural, events);
  }
  enterScene(start, state, rng, events, withWorld(state, lookup));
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
  const scene = requireScene(state.sceneId, withWorld(state, lookup));
  return scene.choices
    .filter((choice) => isVisible(choice, state))
    .map((choice) => {
      const locked = !evaluateAll(choice.requires, state);
      return {
        id: choice.id,
        label: locked
          ? (choice.lockedLabel ?? pickText(choice.label, state))
          : pickText(choice.label, state),
        locked,
        check: choice.check
          ? { ...choice.check, bonus: skillBonus(state.character, choice.check.skill) }
          : null,
      };
    });
}

/** Texto, efeitos e então combate ou mudança de cena. */
function resolveOutcome(
  outcome: Outcome,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
  lookup: SceneLookup,
): void {
  if (outcome.text) events.push({ type: 'narration', text: outcome.text });
  applyEffects(outcome.effects, state, rng, events);
  if (state.status !== 'playing') return;
  if (outcome.combat) {
    const status = startCombat(outcome.combat, state, rng, events);
    finishCombatIfOver(status, state, rng, events, lookup);
    return;
  }
  if (outcome.dungeon) {
    enterScene(startDungeon(state, rng, outcome.dungeon, events), state, rng, events, lookup);
    return;
  }
  if (outcome.travel) {
    enterScene(startTravel(state, rng, outcome.travel, events), state, rng, events, lookup);
    return;
  }
  if (outcome.next) enterScene(outcome.next, state, rng, events, lookup);
}

function finishCombatIfOver(
  status: CombatStatus,
  state: GameState,
  rng: Rng,
  events: GameEvent[],
  lookup: SceneLookup,
): void {
  if (status === 'ongoing') return;
  const combat = state.combat;
  state.combat = null;
  if (status === 'dead' || !combat) return;

  events.push({ type: 'combatEnd', result: status });
  countKills(state, combat.enemies, events);
  if (status === 'victory') {
    state.stats.combatsWon += 1;
    if (combat.spec.boss) state.stats.bossesDefeated += 1;
    const xp = combat.enemies.reduce((sum, e) => sum + requireMonster(e.monsterId).xp, 0);
    // Texto e efeitos da vitória, depois o loot, e só então a cena seguinte.
    const { next: nextScene, ...victory } = combat.spec.victory;
    resolveOutcome(
      { ...victory, effects: [{ type: 'addXp', amount: xp }, ...(victory.effects ?? [])] },
      state,
      rng,
      events,
      lookup,
    );
    if (state.status !== 'playing' || state.combat) return;
    combatLoot(combat.enemies, state, rng, events);
    if (nextScene) enterScene(nextScene, state, rng, events, lookup);
  } else {
    resolveOutcome(combat.spec.fled ?? {}, state, rng, events, lookup);
  }
}

/** Escolhas de cena como ações genéricas (mesmo formato das ações de combate). */
function sceneActions(state: GameState, lookup: SceneLookup): ActionView[] {
  return availableChoices(state, lookup).map((choice) => ({
    id: choice.id,
    label: choice.label,
    detail:
      choice.check && !choice.locked
        ? `${SKILLS[choice.check.skill].name} ${formatModifier(choice.check.bonus)}, CD ${choice.check.dc}`
        : null,
    locked: choice.locked,
    action: { type: 'choose', choiceId: choice.id },
  }));
}

/** Tudo o que o jogador pode fazer agora, seja numa cena ou num combate. */
export function availableActions(state: GameState, lookup: SceneLookup = getScene): ActionView[] {
  if (state.status !== 'playing') return [];
  if (state.combat) return combatActions(state);
  if (state.pendingChoices.length > 0) return levelUpActions(state);
  return sceneActions(state, lookup);
}

/** Ações de inventário + escolhas/combate: tudo o que a UI pode mandar agora. */
export function allActions(state: GameState, lookup: SceneLookup = getScene): ActionView[] {
  return [...availableActions(state, lookup), ...inventoryActions(state)];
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
  lookup = withWorld(next, lookup);

  if (next.combat) {
    if (action.type === 'choose') {
      throw new InvalidActionError('Durante o combate só valem ações de combate.');
    }
    let status: CombatStatus;
    try {
      status = heroAction(action, next, rng, events);
    } catch (error) {
      throw new InvalidActionError((error as Error).message);
    }
    finishCombatIfOver(status, next, rng, events, lookup);
  } else if (isLevelUpAction(action)) {
    try {
      resolveLevelUp(next, action, events);
    } catch (error) {
      throw new InvalidActionError((error as Error).message);
    }
  } else if (isItemAction(action)) {
    try {
      itemAction(action, next, rng, events);
    } catch (error) {
      throw new InvalidActionError((error as Error).message);
    }
  } else {
    if (action.type !== 'choose') {
      throw new InvalidActionError('Não há combate em andamento.');
    }
    if (next.pendingChoices.length > 0) {
      throw new InvalidActionError('Escolha o que ganhou com o novo nível antes de seguir.');
    }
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
    resolveOutcome(outcome, next, rng, events, lookup);
  }

  updateQuests(next, events);
  checkLevelUp(next, rng, events);
  next.turn += 1;
  next.rng = rng.state;
  return { state: next, events };
}

/** Muda os ajustes do idle. Não é uma ação do jogo: não conta turno nem mexe no RNG. */
export function setIdleSettings(state: GameState, patch: Partial<IdleSettings>): GameState {
  return { ...state, idle: { ...state.idle, ...patch } };
}
