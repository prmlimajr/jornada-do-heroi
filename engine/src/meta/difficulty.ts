/**
 * Dificuldade da jornada: força dos inimigos, frequência de perigos na estrada, ouro e a regra
 * de morte. Fica no `GameState` (escolhida na criação, não muda depois).
 */
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';

export type Difficulty = 'facil' | 'normal' | 'dificil' | 'lendario';

export interface DifficultyRules {
  label: string;
  description: string;
  /** Multiplica os PV dos inimigos. */
  enemyHp: number;
  /** Somado ao teste de ataque e ao dano dos inimigos. */
  enemyAttack: number;
  enemyDamage: number;
  /** Multiplica o ouro ganho (loot, cenas, missões). Vender não muda. */
  gold: number;
  /** Multiplica o peso da viagem tranquila (mais = menos emboscadas na estrada). */
  calmRoads: number;
  /**
   * Quantas vezes por jornada o herói fica "à beira da morte" em vez de morrer
   * (acorda com 1 PV e perde parte do ouro). Infinity = sempre.
   */
  rescues: number;
  /** Fração do ouro perdida em cada resgate. */
  rescueGoldLoss: number;
  /** Multiplica os pontos de legado no fim da jornada. */
  legacy: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyRules> = {
  facil: {
    label: 'Fácil',
    description:
      'Inimigos mais fracos, estradas mais calmas e mais ouro. Ao cair, o herói sempre acorda ' +
      'com 1 PV (perdendo metade do ouro). Rende metade do legado.',
    enemyHp: 0.75,
    enemyAttack: -1,
    enemyDamage: -1,
    gold: 1.5,
    calmRoads: 2,
    rescues: Infinity,
    rescueGoldLoss: 0.5,
    legacy: 0.5,
  },
  normal: {
    label: 'Normal',
    description:
      'As regras como foram pensadas. Uma vez por jornada, ao cair, o herói fica à beira da ' +
      'morte e acorda com 1 PV (perdendo metade do ouro). Na segunda, morre.',
    enemyHp: 1,
    enemyAttack: 0,
    enemyDamage: 0,
    gold: 1,
    calmRoads: 1,
    rescues: 1,
    rescueGoldLoss: 0.5,
    legacy: 1,
  },
  dificil: {
    label: 'Difícil',
    description:
      'Inimigos com mais PV e golpes mais fortes, menos ouro e mais emboscadas. Cair é morrer. ' +
      'Rende 50% a mais de legado.',
    enemyHp: 1.25,
    enemyAttack: 1,
    enemyDamage: 1,
    gold: 0.75,
    calmRoads: 0.5,
    rescues: 0,
    rescueGoldLoss: 0,
    legacy: 1.5,
  },
  lendario: {
    label: 'Lendário',
    description:
      'Para quem já conhece o caminho: inimigos muito mais duros, metade do ouro e estradas ' +
      'perigosas. Cair é morrer. Rende o dobro de legado.',
    enemyHp: 1.5,
    enemyAttack: 2,
    enemyDamage: 2,
    gold: 0.5,
    calmRoads: 0.25,
    rescues: 0,
    rescueGoldLoss: 0,
    legacy: 2,
  },
};

export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as Difficulty[];

export const isDifficulty = (v: unknown): v is Difficulty =>
  typeof v === 'string' && v in DIFFICULTIES;

export const rulesOf = (state: Pick<GameState, 'difficulty'>): DifficultyRules =>
  DIFFICULTIES[state.difficulty];

/** Ouro ganho já ajustado pela dificuldade (só ganhos; perdas e vendas não passam aqui). */
export function scaledGold(state: Pick<GameState, 'difficulty'>, amount: number): number {
  return amount > 0 ? Math.max(1, Math.round(amount * rulesOf(state).gold)) : amount;
}

/**
 * O herói chegou a 0 PV. Se a dificuldade ainda permite, fica à beira da morte (1 PV, perde
 * ouro) e devolve true; senão morre e devolve false.
 */
export function heroFalls(state: GameState, cause: string, events: GameEvent[]): boolean {
  const rules = rulesOf(state);
  const hero = state.character;
  if (state.stats.rescues < rules.rescues) {
    state.stats.rescues += 1;
    hero.hp = 1;
    const lost = Math.floor(state.gold * rules.rescueGoldLoss);
    state.gold -= lost;
    const left = rules.rescues - state.stats.rescues;
    events.push({ type: 'rescue', cause, goldLost: lost, rescuesLeft: left });
    return true;
  }
  state.status = 'dead';
  state.stats.deathCause = cause;
  events.push({ type: 'death', name: hero.name, cause });
  return false;
}
