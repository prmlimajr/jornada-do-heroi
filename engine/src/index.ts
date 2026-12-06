// Núcleo
export { Rng, createRngState } from './core/rng';
export type { RngState } from './core/rng';
export { roll, parseDice, d20 } from './core/dice';
export type { RollResult, DieRoll } from './core/dice';
export { skillCheck } from './core/checks';
export type { SkillCheckResult } from './core/checks';

// Personagem
export {
  ATTRIBUTES,
  ATTRIBUTE_INFO,
  emptyAttributes,
  formatModifier,
} from './character/attributes';
export type { AttributeId, Attributes } from './character/attributes';
export {
  POINT_BUY_BUDGET,
  POINT_BUY_MIN,
  POINT_BUY_MAX,
  pointBuyCost,
  pointBuySpent,
  pointBuyRemaining,
  canAdjust,
  validatePointBuy,
} from './character/pointBuy';
export { SKILLS, SKILL_IDS, TRAINED_BONUS } from './character/skills';
export type { SkillId } from './character/skills';
export {
  deriveStats,
  finalAttributes,
  maxHp,
  maxMp,
  defense,
  skillBonus,
  extraSkillCount,
} from './character/derive';
export type { CharacterBuild } from './character/derive';
export {
  NAME_MAX_LENGTH,
  emptyDraft,
  validateDraft,
  isDraftValid,
  draftTrainedSkills,
  previewCharacter,
  createCharacter,
} from './character/create';
export type { CharacterDraft, DraftErrors, DraftStep, CreateResult } from './character/create';
export type {
  Character,
  CharacterClass,
  ClassFeature,
  DerivedStats,
  Race,
  Trait,
  TraitEffect,
} from './character/types';

// Conteúdo
export { RACES, getRace } from './content/races';
export { CLASSES, getClass } from './content/classes';

// Cenas e jogo
export type {
  Adventure,
  Choice,
  Condition,
  Effect,
  Outcome,
  Scene,
  SceneLookup,
  TextVariant,
} from './scenes/types';
export { validateScenes } from './scenes/validate';
export { ADVENTURES, getAdventure, getScene } from './content/scenes';
export { SAVE_VERSION } from './game/state';
export type { GameState, GameStatus, PlayerAction } from './game/state';
export type { GameEvent } from './game/events';
export { describeEvent } from './game/events';
export { newGame, step, availableChoices, sceneText, InvalidActionError } from './game/step';
export type { ChoiceView, StepResult } from './game/step';
