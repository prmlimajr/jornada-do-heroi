import type { GameState } from '../game/state';

/** Uma linha do log narrativo, como a UI mostra. Guardada junto da jornada. */
export interface LogLine {
  kind: string;
  text: string;
}

/** Jornada em andamento (store `runs`). */
export interface RunRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  state: GameState;
  /** Últimas linhas do log, para retomar a leitura de onde parou. */
  log: LogLine[];
}

/** Jornada encerrada (store `history`), para o Salão dos Heróis. */
export interface RunSummary {
  id: string;
  heroName: string;
  raceId: string;
  classId: string;
  level: number;
  adventureId: string;
  status: 'dead' | 'finished';
  result: 'victory' | 'retreat' | null;
  deathCause: string | null;
  xp: number;
  gold: number;
  turns: number;
  enemiesDefeated: number;
  startedAt: string;
  endedAt: string;
}

/** Dados que sobrevivem entre jornadas (store `profile`). Legado e conquistas entram depois. */
export interface Profile {
  version: number;
  createdAt: string;
  totals: { runsStarted: number; victories: number; deaths: number };
}

/** Arquivo de backup exportado/importado. */
export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  profile: Profile | null;
  runs: RunRecord[];
  history: RunSummary[];
}

export const BACKUP_FORMAT = 'jornada-do-heroi';
export const BACKUP_VERSION = 1;
export const PROFILE_VERSION = 1;
/** Quantas linhas do log guardar por jornada. */
export const MAX_LOG_LINES = 300;
/** Quantos autosaves anteriores manter por jornada. */
export const MAX_SNAPSHOTS = 3;
