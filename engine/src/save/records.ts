import type { GameState } from '../game/state';
import { SaveError, loadState } from './migrate';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  MAX_LOG_LINES,
  PROFILE_VERSION,
  type Backup,
  type LogLine,
  type Profile,
  type RunRecord,
  type RunSummary,
} from './types';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function newProfile(now: string): Profile {
  return {
    version: PROFILE_VERSION,
    createdAt: now,
    totals: { runsStarted: 0, victories: 0, deaths: 0 },
  };
}

/** Monta o registro de uma jornada para salvar. Guarda só as últimas linhas do log. */
export function makeRunRecord(
  id: string,
  state: GameState,
  log: readonly LogLine[],
  createdAt: string,
  now: string,
): RunRecord {
  return {
    id,
    createdAt,
    updatedAt: now,
    state,
    log: log.slice(-MAX_LOG_LINES).map(({ kind, text }) => ({ kind, text })),
  };
}

/** Valida e migra um registro de jornada lido do armazenamento ou de um backup. */
export function loadRunRecord(raw: unknown): RunRecord {
  if (!isObject(raw)) throw new SaveError('Jornada inválida.');
  const { id, createdAt, updatedAt, log } = raw;
  if (typeof id !== 'string' || id === '') throw new SaveError('Jornada sem id.');
  if (typeof createdAt !== 'string' || typeof updatedAt !== 'string') {
    throw new SaveError('Jornada sem datas.');
  }
  const lines = Array.isArray(log)
    ? log.filter(
        (l): l is LogLine =>
          isObject(l) && typeof l.kind === 'string' && typeof l.text === 'string',
      )
    : [];
  return { id, createdAt, updatedAt, state: loadState(raw.state), log: lines };
}

/** Resumo de uma jornada encerrada, para o Salão dos Heróis. */
export function summarizeRun(record: RunRecord, endedAt: string): RunSummary {
  const { state } = record;
  if (state.status === 'playing') throw new Error('A jornada ainda está em andamento.');
  return {
    id: record.id,
    heroName: state.character.name,
    raceId: state.character.raceId,
    classId: state.character.classId,
    level: state.character.level,
    adventureId: state.adventureId,
    status: state.status,
    result: state.result,
    deathCause: state.stats.deathCause,
    xp: state.xp,
    gold: state.gold,
    turns: state.turn,
    enemiesDefeated: state.stats.enemiesDefeated,
    startedAt: record.createdAt,
    endedAt,
  };
}

/** Atualiza os totais do perfil quando uma jornada termina. */
export function recordEnding(profile: Profile, state: GameState): Profile {
  const totals = { ...profile.totals };
  if (state.status === 'dead') totals.deaths += 1;
  if (state.status === 'finished' && state.result === 'victory') totals.victories += 1;
  return { ...profile, totals };
}

export function createBackup(
  profile: Profile | null,
  runs: RunRecord[],
  history: RunSummary[],
  now: string,
): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now,
    profile,
    runs,
    history,
  };
}

export interface ParsedBackup {
  backup: Backup;
  /** Jornadas que não puderam ser lidas (ficam de fora). */
  problems: string[];
}

function isSummary(v: unknown): v is RunSummary {
  return (
    isObject(v) &&
    typeof v.id === 'string' &&
    typeof v.heroName === 'string' &&
    (v.status === 'dead' || v.status === 'finished')
  );
}

function isProfile(v: unknown): v is Profile {
  return isObject(v) && typeof v.version === 'number' && isObject(v.totals);
}

/** Lê o texto de um arquivo de backup. Jornadas com problema são descartadas e listadas. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SaveError('O arquivo não é um JSON válido.');
  }
  if (!isObject(raw) || raw.format !== BACKUP_FORMAT) {
    throw new SaveError('Este arquivo não é um backup da Jornada do Herói.');
  }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) {
    throw new SaveError('Backup de uma versão mais nova do jogo.');
  }

  const problems: string[] = [];
  const runs: RunRecord[] = [];
  for (const [i, item] of (Array.isArray(raw.runs) ? raw.runs : []).entries()) {
    try {
      runs.push(loadRunRecord(item));
    } catch (error) {
      const name =
        isObject(item) && isObject(item.state) && isObject(item.state.character)
          ? String(item.state.character.name)
          : `#${i + 1}`;
      problems.push(`Jornada ${name}: ${(error as Error).message}`);
    }
  }
  const history = (Array.isArray(raw.history) ? raw.history : []).filter(isSummary);
  const profile = isProfile(raw.profile) ? raw.profile : null;

  return {
    backup: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
      profile,
      runs,
      history,
    },
    problems,
  };
}

/** Junta dois perfis: os totais ficam com o maior valor de cada um. */
export function mergeProfiles(a: Profile | null, b: Profile | null): Profile | null {
  if (!a || !b) return a ?? b;
  return {
    ...a,
    createdAt: a.createdAt < b.createdAt ? a.createdAt : b.createdAt,
    totals: {
      runsStarted: Math.max(a.totals.runsStarted, b.totals.runsStarted),
      victories: Math.max(a.totals.victories, b.totals.victories),
      deaths: Math.max(a.totals.deaths, b.totals.deaths),
    },
  };
}
