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
  armorPenalty,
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
  CombatSpec,
  EncounterEnemy,
  Choice,
  Condition,
  Effect,
  Outcome,
  Scene,
  SceneLookup,
  TextVariant,
} from './scenes/types';
export { validateScenes } from './scenes/validate';
export {
  ADVENTURES,
  DUNGEON_ADVENTURE,
  WORLD_ADVENTURE,
  getAdventure,
  getScene,
} from './content/scenes';

// Masmorras procedurais
export { THEMES, getTheme } from './content/dungeons';
export { generateDungeon, MAX_DUNGEON_ND, MIN_ROOMS, MAX_ROOMS } from './world/dungeon/generate';
export { dungeonMap, dungeonProgress } from './world/dungeon/map';
export type { MapNode } from './world/dungeon/map';
export type { DungeonRoom, DungeonState, DungeonTheme, RoomKind } from './world/dungeon/types';

// Mapa-múndi, cidade e missões
export { REGIONS, START_REGION, getRegion } from './content/world/regions';
export { MAX_QUESTS, regionNd } from './world/quests';
export { cityId, isCityScene, templeCost } from './world/city';
export type { Quest, QuestKind, Region, WorldState } from './world/types';
export { SAVE_VERSION } from './game/state';
export type {
  GameState,
  GameStatus,
  PlayerAction,
  CombatState,
  RunStats,
  PendingChoice,
} from './game/state';
export type { GameEvent } from './game/events';
export { describeEvent } from './game/events';
export {
  newGame,
  step,
  availableChoices,
  availableActions,
  allActions,
  sceneText,
  adventureTitle,
  findScene,
  InvalidActionError,
} from './game/step';
export type { ChoiceView, StepResult } from './game/step';

// Combate
export type {
  Combatant,
  DamageType,
  Distance,
  Monster,
  MonsterAttack,
  Weapon,
} from './combat/types';
export { DAMAGE_TYPES, DAMAGE_TYPE_NAMES } from './combat/types';
export type { ActionView } from './combat/actions';
export { simpleCombatPolicy } from './combat/policy';
export type { CombatPolicyOptions } from './combat/policy';
export { SPELLS, getSpell } from './content/spells';
export type { Spell } from './content/spells';
export { healthLabel } from './combat/actions';
export { describeKnowledge, heroDefense, isMonsterKnown } from './combat/combat';
export {
  heroWeapon,
  heroSpells,
  sneakDice,
  defendBonus,
  heroAttackBonus,
  heroDamageText,
  label as combatantLabel,
} from './combat/attack';
export { MONSTERS, getMonster } from './content/monsters';
export { UNARMED } from './combat/attack';

// Itens
export { ITEMS, getItem, isWeapon, isArmor, isShield, isConsumable } from './content/items';
export { LOOT_TABLES, getLootTable } from './content/tables/loot';
export type { LootTable, LootEntry } from './content/tables/loot';
export {
  ITEM_CATEGORIES,
  ITEM_CATEGORY_NAMES,
  EQUIPMENT_SLOTS,
  EQUIPMENT_SLOT_NAMES,
  PROFICIENCY_NAMES,
} from './items/types';
export type {
  Item,
  ItemCategory,
  ItemStack,
  Equipment,
  EquipmentSlot,
  Proficiency,
  WeaponItem,
  ArmorItem,
  ShieldItem,
  ConsumableItem,
} from './items/types';
export {
  cannotEquip,
  carryCapacity,
  usedSlots,
  itemCount,
  itemLabel,
  startingGear,
} from './items/inventory';
export { inventoryView, inventoryActions } from './items/actions';
export type { InventoryView, InventoryEntry } from './items/actions';

// Poderes e progressão
export { POWERS, getPower } from './content/powers';
export type { Power, PowerEffect, PowerAction, PowerRequirements } from './powers/types';
export { heroPowers, heroPowerIds, hasPower } from './powers/powers';
export {
  MAX_LEVEL,
  XP_TABLE,
  POWER_OPTIONS,
  xpForLevel,
  eligiblePowers,
  canTakePower,
  levelUpActions,
} from './progression/levels';

// Save
export type { Backup, Heirloom, LogLine, Profile, RunRecord, RunSummary } from './save/types';
export { MAX_LOG_LINES, MAX_SNAPSHOTS, BACKUP_FORMAT } from './save/types';
export { SaveError, migrateState, checkContent, loadState, MIGRATIONS } from './save/migrate';
export type { Migration } from './save/migrate';
export {
  newProfile,
  makeRunRecord,
  loadRunRecord,
  summarizeRun,
  loadProfile,
  createBackup,
  parseBackup,
  mergeProfiles,
} from './save/records';
export type { ParsedBackup } from './save/records';

// Idle (fase 9)
export { IDLE_PROFILES, IDLE_SPEEDS, defaultIdleSettings } from './idle/types';
export type {
  IdleDecision,
  IdlePauseReason,
  IdleProfile,
  IdleSettings,
  IdleStyle,
} from './idle/types';
export { idleDecision, IMPORTANT_TAG, PAUSE_TEXT } from './idle/policy';
export {
  IDLE_MAX_REPEATS,
  OFFLINE_MAX_HOURS,
  RepeatGuard,
  OFFLINE_SECONDS_PER_ACTION,
  describeIdleReport,
  formatDuration,
  idleReport,
  offlineActions,
  runIdle,
} from './idle/run';
export type { IdleReport, IdleRunOptions, IdleRunResult } from './idle/run';
export { dungeonChoice, hurt } from './idle/dungeon';
export type { DungeonPolicyOptions } from './idle/dungeon';
export { POWER_PREFERENCE, levelUpAction, preferred } from './idle/powers';
export { bestEquipUpgrade, gearGain } from './idle/gear';
export { setIdleSettings } from './game/step';

// Legado e dificuldade (fase 10)
export { DIFFICULTIES, DIFFICULTY_IDS, isDifficulty, rulesOf } from './meta/difficulty';
export type { Difficulty, DifficultyRules } from './meta/difficulty';
export {
  MAX_HEIRLOOMS,
  buyUpgrade,
  canUseHeirlooms,
  isLocked,
  legacyAvailable,
  legacyBreakdown,
  nextUpgradeCost,
  recordEnding,
  startRun,
  startingBonuses,
  unlockerOf,
  upgradeTier,
} from './meta/legacy';
export type {
  LegacyBreakdown,
  LegacyLine,
  RunSetup,
  StartedRun,
  StartingBonuses,
} from './meta/legacy';
export { LEGACY_UPGRADES, getLegacyUpgrade } from './content/legacy';
export type { LegacyKind, LegacyUpgrade } from './content/legacy';
export type { NewGameOptions } from './game/step';
