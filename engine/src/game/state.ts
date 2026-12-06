import type { Character } from '../character/types';
import type { RngState } from '../core/rng';

/** Versão do formato do GameState. Mudou o formato? Incremente e escreva uma migração (fase 4). */
export const SAVE_VERSION = 1;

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
}

export type PlayerAction = { type: 'choose'; choiceId: string };
