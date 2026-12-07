/**
 * Legado: o que sobrevive à morte. No fim de cada jornada o herói rende pontos de legado
 * (nível, chefes, missões, regiões, vitória), que compram melhorias na loja de legado
 * (content/legacy.ts): raças, classes, a dificuldade Lendária, bônus de início e o cofre de
 * heranças. Tudo puro: recebe e devolve o `Profile`.
 */
import { getClass } from '../content/classes';
import { getItem } from '../content/items';
import { LEGACY_UPGRADES, getLegacyUpgrade, type LegacyKind } from '../content/legacy';
import type { Character } from '../character/types';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import { newGame, type StepResult } from '../game/step';
import { addItems, cannotEquip, equipItem, itemLabel } from '../items/inventory';
import type { Heirloom, Profile } from '../save/types';
import { gearGain } from '../idle/gear';
import { DIFFICULTIES, type Difficulty } from './difficulty';

/** Quantas heranças o cofre guarda (ficam as mais valiosas). */
export const MAX_HEIRLOOMS = 6;

export interface LegacyLine {
  label: string;
  points: number;
}

export interface LegacyBreakdown {
  lines: LegacyLine[];
  /** Soma das linhas, antes da dificuldade. */
  base: number;
  multiplier: number;
  total: number;
}

/** Ações mínimas para uma jornada sem nenhum feito render o ponto de consolação. */
export const LEGACY_MIN_TURNS = 30;

/**
 * Pontos de legado de uma jornada encerrada (ou em andamento, como prévia). O nível conta a
 * partir do 2º e o final vitorioso só vale com um chefe vencido ou nível 5: aposentar logo de
 * saída não rende nada. Quem jogou um pouco ganha pelo menos 1 ponto.
 */
export function legacyBreakdown(state: GameState): LegacyBreakdown {
  const { stats } = state;
  const level = state.character.level;
  const lines: LegacyLine[] = [
    { label: `Nível ${level}`, points: (level - 1) * 2 },
    { label: `${stats.bossesDefeated} chefe(s) vencido(s)`, points: stats.bossesDefeated * 3 },
    {
      label: `${stats.enemiesDefeated} inimigo(s) derrotado(s)`,
      points: Math.floor(stats.enemiesDefeated / 5),
    },
  ];
  if (state.world) {
    lines.push({
      label: `${state.world.questsDone} missão(ões) entregue(s)`,
      points: state.world.questsDone,
    });
    const regions = Math.max(0, state.world.visited.length - 1);
    lines.push({ label: `${regions} região(ões) nova(s)`, points: regions * 5 });
  }
  const earned = stats.bossesDefeated > 0 || level >= 5;
  if (state.status === 'finished' && state.result === 'victory' && earned) {
    lines.push({ label: 'Final vitorioso', points: 10 });
  }
  const shown = lines.filter((l) => l.points > 0);
  const base = shown.reduce((sum, l) => sum + l.points, 0);
  const multiplier = DIFFICULTIES[state.difficulty].legacy;
  const consolation = base > 0 || state.turn >= LEGACY_MIN_TURNS ? 1 : 0;
  return {
    lines: shown,
    base,
    multiplier,
    total: Math.max(consolation, Math.round(base * multiplier)),
  };
}

export const legacyAvailable = (profile: Profile) => profile.legacy.earned - profile.legacy.spent;

export const upgradeTier = (profile: Profile, id: string) => profile.upgrades[id] ?? 0;

/** Preço do próximo nível da melhoria, ou null se já está no máximo (ou não existe). */
export function nextUpgradeCost(profile: Profile, id: string): number | null {
  const upgrade = getLegacyUpgrade(id);
  if (!upgrade) return null;
  return upgrade.costs[upgradeTier(profile, id)] ?? null;
}

/** Compra o próximo nível de uma melhoria. Erro (em português) se não der. */
export function buyUpgrade(profile: Profile, id: string): Profile {
  const upgrade = getLegacyUpgrade(id);
  if (!upgrade) throw new Error('Melhoria desconhecida.');
  const cost = nextUpgradeCost(profile, id);
  if (cost === null) throw new Error('Esta melhoria já está completa.');
  if (legacyAvailable(profile) < cost) throw new Error('Pontos de legado insuficientes.');
  return {
    ...profile,
    legacy: { ...profile.legacy, spent: profile.legacy.spent + cost },
    upgrades: { ...profile.upgrades, [id]: upgradeTier(profile, id) + 1 },
  };
}

/** Raça, classe ou dificuldade ainda bloqueada? (o que nenhuma melhoria bloqueia, está livre) */
export function isLocked(profile: Profile | null, kind: LegacyKind, id: string): boolean {
  const upgrade = LEGACY_UPGRADES.find((u) => u.kind === kind && u.unlocks === id);
  if (!upgrade) return false;
  return !profile || upgradeTier(profile, upgrade.id) === 0;
}

/** A melhoria que libera algo (para a tela mostrar o preço). */
export const unlockerOf = (kind: LegacyKind, id: string) =>
  LEGACY_UPGRADES.find((u) => u.kind === kind && u.unlocks === id);

export interface StartingBonuses {
  gold: number;
  potions: number;
}

export function startingBonuses(profile: Profile | null): StartingBonuses {
  const bonuses = { gold: 0, potions: 0 };
  if (!profile) return bonuses;
  for (const upgrade of LEGACY_UPGRADES) {
    const tier = upgradeTier(profile, upgrade.id);
    bonuses.gold += (upgrade.perTier?.gold ?? 0) * tier;
    bonuses.potions += (upgrade.perTier?.potions ?? 0) * tier;
  }
  return bonuses;
}

export const canUseHeirlooms = (profile: Profile | null) =>
  !!profile && upgradeTier(profile, 'cofre-da-familia') > 0;

/** O item mais valioso com encantamento que o herói usa (ou carrega), ou null. */
export function heirloomOf(hero: Character): string | null {
  const candidates = hero.inventory
    .map((s) => getItem(s.itemId))
    .filter((i) => !!i && 'magic' in i && (i.magic ?? 0) > 0);
  candidates.sort((a, b) => b!.price - a!.price);
  return candidates[0]?.id ?? null;
}

/** Guarda a herança do herói no cofre (mantém só as mais valiosas). */
export function addHeirloom(profile: Profile, heirloom: Heirloom): Profile {
  const price = (h: Heirloom) => getItem(h.itemId)?.price ?? 0;
  const heirlooms = [...profile.heirlooms, heirloom]
    .sort((a, b) => price(b) - price(a))
    .slice(0, MAX_HEIRLOOMS);
  return { ...profile, heirlooms };
}

/** Fim de jornada: totais, pontos de legado e herança. */
export function recordEnding(profile: Profile, state: GameState, runId = ''): Profile {
  const totals = { ...profile.totals };
  if (state.status === 'dead') totals.deaths += 1;
  if (state.status === 'finished' && state.result === 'victory') totals.victories += 1;
  const points = state.status === 'playing' ? 0 : legacyBreakdown(state).total;
  let next: Profile = {
    ...profile,
    totals,
    legacy: { ...profile.legacy, earned: profile.legacy.earned + points },
  };
  const itemId = state.status === 'playing' ? null : heirloomOf(state.character);
  if (itemId && !profile.heirlooms.some((h) => h.id === runId && runId !== '')) {
    next = addHeirloom(next, {
      id: runId || `${state.character.name}-${state.turn}`,
      itemId,
      heroName: state.character.name,
    });
  }
  return next;
}

export interface RunSetup {
  difficulty: Difficulty;
  /** Herança escolhida (id no cofre), se houver. */
  heirloomId?: string | null;
}

export interface StartedRun extends StepResult {
  /** O perfil depois de tirar a herança do cofre. */
  profile: Profile | null;
}

/**
 * Começa uma jornada com a dificuldade e o legado: ouro e poções de início e a herança
 * escolhida (sai do cofre e já vem equipada, se o herói souber usar).
 */
export function startRun(
  character: Character,
  seed: number | string,
  adventureId: string,
  profile: Profile | null,
  setup: RunSetup,
): StartedRun {
  if (isLocked(profile, 'raca', character.raceId)) throw new Error('Raça bloqueada.');
  if (isLocked(profile, 'classe', character.classId)) throw new Error('Classe bloqueada.');
  if (isLocked(profile, 'dificuldade', setup.difficulty)) throw new Error('Dificuldade bloqueada.');
  if (!getClass(character.classId)) throw new Error('Classe desconhecida.');
  const { state, events } = newGame(character, seed, adventureId, undefined, undefined, {
    difficulty: setup.difficulty,
  });
  const extra: GameEvent[] = [];
  const bonuses = startingBonuses(profile);
  if (bonuses.gold > 0) {
    state.gold += bonuses.gold;
    extra.push({ type: 'gold', amount: bonuses.gold, total: state.gold });
  }
  if (bonuses.potions > 0) addItems(state.character, 'pocao-de-cura', bonuses.potions, extra);
  let nextProfile = profile;
  const heirloom =
    setup.heirloomId && canUseHeirlooms(profile)
      ? profile!.heirlooms.find((h) => h.id === setup.heirloomId)
      : undefined;
  if (heirloom && getItem(heirloom.itemId)) {
    const item = getItem(heirloom.itemId)!;
    extra.push({
      type: 'narration',
      text: `Do cofre da família, você leva ${itemLabel(item)}, herança de ${heirloom.heroName}.`,
    });
    addItems(state.character, heirloom.itemId, 1, extra);
    if (
      cannotEquip(state.character, heirloom.itemId) === null &&
      gearGain(state.character, item) > 0
    ) {
      equipItem(state.character, heirloom.itemId, extra);
    }
    nextProfile = { ...profile!, heirlooms: profile!.heirlooms.filter((h) => h !== heirloom) };
  }
  return { state, events: [...events, ...extra], profile: nextProfile };
}
