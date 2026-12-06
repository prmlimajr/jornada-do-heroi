import type { Character } from '../character/types';
import type { RngState } from '../core/rng';
import type { Combatant, DamageType } from '../combat/types';
import type { CombatSpec } from '../scenes/types';
import type { EquipmentSlot } from '../items/types';

/** Versão do formato do GameState. Mudou o formato? Incremente e escreva uma migração (fase 4). */
export const SAVE_VERSION = 2;

export type GameStatus = 'playing' | 'dead' | 'finished';

/** Estado completo de uma jornada. JSON puro: salvar é serializar isto. */
export interface GameState {
  version: number;
  character: Character;
  rng: RngState;
  adventureId: string;
  sceneId: string;
  /** Quantas vezes cada cena foi visitada. */
  sceneVisits: Record<string, number>;
  /** Marcadores da história. Ausente = 0. */
  flags: Record<string, number>;
  /** Escolhas `once` já usadas, como "cena/escolha". */
  usedChoices: string[];
  xp: number;
  gold: number;
  status: GameStatus;
  result: 'victory' | 'retreat' | null;
  /** Número de ações tomadas. */
  turn: number;
  /** Combate em andamento, ou null. Durante o combate só valem ações de combate. */
  combat: CombatState | null;
  /** O que o herói sabe de cada monstro: "fraco:impacto", "resiste:corte". */
  bestiary: Record<string, string[]>;
  stats: RunStats;
}

export interface CombatState {
  enemies: Combatant[];
  /** Ordem de iniciativa: "hero" e ids dos inimigos. */
  order: string[];
  round: number;
  /** +5 na Defesa até o próximo turno do herói. */
  heroDefending: boolean;
  /** Inimigos já examinados (exame é livre, uma vez por inimigo). */
  examined: string[];
  /** Elemento atual das magias do herói. */
  spellElement: DamageType;
  spec: CombatSpec;
}

export interface RunStats {
  enemiesDefeated: number;
  combatsWon: number;
  deathCause: string | null;
}

export type PlayerAction =
  | { type: 'choose'; choiceId: string }
  /** `special`: Ataque Especial do guerreiro (+4 no ataque, 1 PM). */
  | { type: 'attack'; targetId: string; weapon: 'melee' | 'ranged'; special?: boolean }
  | { type: 'cast'; spellId: string; targetId: string }
  /** Troca o elemento das magias (ação livre). */
  | { type: 'setElement'; element: DamageType }
  | { type: 'approach'; targetId: string }
  | { type: 'retreat' }
  | { type: 'defend' }
  | { type: 'examine'; targetId: string }
  | { type: 'flee' }
  /** Usa um consumível. Em combate, gasta o turno. */
  | { type: 'useItem'; itemId: string }
  /** Equipar, guardar e largar: só fora de combate. */
  | { type: 'equip'; itemId: string }
  | { type: 'unequip'; slot: EquipmentSlot }
  | { type: 'drop'; itemId: string };
