import type { Backup, Profile, RunRecord, RunSummary } from '@jornada/engine';

/** Uma jornada salva; `record` é null quando o save principal não pôde ser lido. */
export interface RunListing {
  id: string;
  record: RunRecord | null;
  error: string | null;
  /** Há autosaves anteriores para tentar restaurar. */
  hasSnapshots: boolean;
}

export interface LoadedRun {
  record: RunRecord;
  /** O save principal estava quebrado e foi usado o autosave anterior mais recente. */
  restoredFromSnapshot: boolean;
}

export interface ImportResult {
  runs: number;
  history: number;
}

/**
 * Onde os dados do jogador moram. A implementação padrão usa IndexedDB;
 * o resto do frontend só conhece esta interface.
 */
export interface GameStorage {
  listRuns(): Promise<RunListing[]>;
  loadRun(id: string): Promise<LoadedRun>;
  /** Salva a jornada; com `snapshot`, guarda também um autosave (mantém os últimos). */
  saveRun(record: RunRecord, options?: { snapshot?: boolean }): Promise<void>;
  deleteRun(id: string): Promise<void>;
  /** Move uma jornada encerrada para o histórico. */
  archiveRun(summary: RunSummary): Promise<void>;
  listHistory(): Promise<RunSummary[]>;
  getProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  exportAll(now: string): Promise<Backup>;
  /** Mescla um backup: jornadas e histórico por id (fica a versão mais recente). */
  importAll(backup: Backup): Promise<ImportResult>;
  /** Pede armazenamento persistente. null = navegador não suporta. */
  requestPersistence(): Promise<boolean | null>;
}
