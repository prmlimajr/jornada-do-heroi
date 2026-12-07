import { create } from 'zustand';
import {
  allActions,
  createCharacter,
  describeEvent,
  emptyDraft,
  makeRunRecord,
  newProfile,
  parseBackup,
  recordEnding,
  buyUpgrade,
  startRun,
  describeIdleReport,
  formatDuration,
  idleDecision,
  idleReport,
  offlineActions,
  RepeatGuard,
  runIdle,
  setIdleSettings,
  PAUSE_TEXT,
  step,
  summarizeRun,
} from '@jornada/engine';
import type {
  Backup,
  CharacterDraft,
  Difficulty,
  GameEvent,
  GameState,
  IdleSettings,
  LogLine,
  Profile,
  RunSummary,
} from '@jornada/engine';
import type { LogEntry, LogKind } from '../components/LogPanel';
import { createIndexedDbStorage } from '../storage/indexedDb';
import type { GameStorage, RunListing } from '../storage/types';

/**
 * Store fino: guarda o estado da tela, repassa ações ao engine e persiste no armazenamento.
 * Nenhuma regra de jogo aqui.
 */

export type Screen = 'loading' | 'home' | 'creating' | 'playing';

/** Resumo do progresso offline, mostrado ao voltar. */
export interface AwayReport {
  duration: string;
  lines: string[];
}

export interface Notice {
  kind: 'info' | 'error';
  text: string;
}

interface GameStore {
  screen: Screen;
  runs: RunListing[];
  history: RunSummary[];
  profile: Profile | null;
  /** Armazenamento persistente concedido? null = navegador não suporta. */
  persistent: boolean | null;
  notice: Notice | null;

  draft: CharacterDraft;
  /** Aventura escolhida no fim da criação: a Cripta (escrita à mão) ou masmorras geradas. */
  adventureId: string;
  difficulty: Difficulty;
  /** Herança do cofre escolhida para o novo herói (id), ou null. */
  heirloomId: string | null;
  runId: string | null;
  runCreatedAt: string | null;
  game: GameState | null;
  log: LogEntry[];
  /** Por que a auto-exploração parou por último (some quando ela volta a rodar). */
  idlePause: string | null;
  awayReport: AwayReport | null;

  init: () => Promise<void>;
  newRun: () => void;
  cancelCreation: () => void;
  setDraft: (draft: CharacterDraft) => void;
  setAdventure: (adventureId: string) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setHeirloom: (heirloomId: string | null) => void;
  /** Compra o próximo nível de uma melhoria na loja de legado. */
  buyLegacy: (upgradeId: string) => Promise<void>;
  startGame: () => void;
  continueRun: (id: string) => Promise<void>;
  deleteRun: (id: string) => Promise<void>;
  /** Executa uma das ações de `allActions` (cena, combate ou inventário) pelo id. */
  act: (actionId: string) => void;
  goHome: () => Promise<void>;
  exportBackup: () => Promise<Backup>;
  importBackup: (text: string) => Promise<void>;
  dismissNotice: () => void;
  /** Liga, desliga ou ajusta a auto-exploração. */
  setIdle: (patch: Partial<IdleSettings>) => void;
  dismissAway: () => void;
}

const storage: GameStorage = createIndexedDbStorage();

let nextLogId = 1;

function kindOf(event: GameEvent): LogKind {
  switch (event.type) {
    case 'narration':
      return 'narration';
    case 'check':
      return event.success ? 'success' : 'failure';
    case 'damage':
    case 'death':
    case 'rescue':
      return 'danger';
    case 'xp':
    case 'gold':
    case 'heal':
    case 'mp':
      return 'reward';
    case 'attack':
      if (!event.hit) return 'miss';
      return event.byHero ? 'success' : 'danger';
    case 'enemyDown':
    case 'discovery':
      return 'success';
    case 'item':
      if (event.change === 'gain') return 'reward';
      return event.change === 'use' ? 'narration' : 'failure';
    case 'equip':
      return 'system';
    case 'levelUp':
    case 'power':
      return 'reward';
    case 'combatStart':
    case 'combatEnd':
      return 'combat';
    case 'initiative':
    case 'adventureEnd':
    case 'dungeon':
    case 'region':
      return 'system';
    case 'quest':
      return event.change === 'abandoned' ? 'system' : 'reward';
  }
}

/** Linhas do log mantidas na memória (o save guarda menos). */
const MAX_LOG = 400;
const trim = (log: LogEntry[]) => (log.length > MAX_LOG ? log.slice(-MAX_LOG) : log);
/** Com o idle rodando, grava no máximo a cada tanto (e sempre em marcos e pausas). */
const IDLE_SAVE_EVERY_MS = 2000;
/** Ausência (aba escondida) que vira progresso offline ao voltar. */
const AWAY_MIN_MS = 60_000;

const toLog = (events: GameEvent[]): LogEntry[] =>
  events.map((event) => ({ id: nextLogId++, kind: kindOf(event), text: describeEvent(event) }));

const fromSaved = (lines: LogLine[]): LogEntry[] =>
  lines.map((line) => ({ id: nextLogId++, kind: line.kind as LogKind, text: line.text }));

const now = () => new Date().toISOString();

/** Gravações em fila, na ordem em que acontecem. */
let saveQueue: Promise<void> = Promise.resolve();

let idleTimer: ReturnType<typeof setTimeout> | null = null;
let lastIdleSave = 0;
let idleGuard = new RepeatGuard();
let hiddenAt: number | null = null;

export const useGameStore = create<GameStore>((set, get) => {
  const fail = (error: unknown) =>
    set({ notice: { kind: 'error', text: `Erro ao salvar: ${(error as Error).message}` } });

  const enqueue = (task: () => Promise<void>) => {
    saveQueue = saveQueue.then(task).catch(fail);
    return saveQueue;
  };

  async function refresh() {
    const [runs, history, profile] = await Promise.all([
      storage.listRuns(),
      storage.listHistory(),
      storage.getProfile(),
    ]);
    set({ runs, history, profile });
  }

  /** Salva a jornada atual; se ela terminou, arquiva no histórico e atualiza o perfil. */
  function persist(previous: GameState | null) {
    const { game, log, runId, runCreatedAt } = get();
    if (!game || !runId || !runCreatedAt) return;
    const record = makeRunRecord(runId, game, log, runCreatedAt, now());
    if (game.status === 'playing') {
      const milestone =
        !previous ||
        previous.sceneId !== game.sceneId ||
        (previous.combat === null) !== (game.combat === null);
      void enqueue(() => storage.saveRun(record, { snapshot: milestone }));
      return;
    }
    void enqueue(async () => {
      await storage.archiveRun(summarizeRun(record, now()));
      const profile = (await storage.getProfile()) ?? newProfile(now());
      const updated = recordEnding(profile, game, runId);
      await storage.saveProfile(updated);
      set({ profile: updated });
    });
  }

  function stopIdleLoop() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
  }

  function scheduleIdle() {
    stopIdleLoop();
    const { game, screen } = get();
    if (!game || screen !== 'playing' || !game.idle.active || game.status !== 'playing') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    idleTimer = setTimeout(idleTick, game.idle.speedMs);
  }

  /** Uma ação do idle: a política decide; numa pausa, desliga e explica. */
  function idleTick() {
    idleTimer = null;
    const { game, log } = get();
    if (!game || !game.idle.active || game.status !== 'playing') return;
    const decision = idleDecision(game, game.idle);
    const stuck = decision.kind === 'act' && idleGuard.stuck(game, decision.label);
    if (decision.kind === 'pause' || stuck) {
      const text = decision.kind === 'pause' ? decision.text : PAUSE_TEXT.travado;
      set({ game: setIdleSettings(game, { active: false }), idlePause: text });
      persist(null);
      return;
    }
    const { state, events } = step(game, decision.action);
    const echo: LogEntry = { id: nextLogId++, kind: 'choice', text: `⟳ ${decision.label}` };
    set({ game: state, log: trim([...log, echo, ...toLog(events)]) });
    const milestone = state.status !== 'playing' || state.sceneId !== game.sceneId;
    if (milestone || Date.now() - lastIdleSave > IDLE_SAVE_EVERY_MS) {
      lastIdleSave = Date.now();
      persist(game);
    }
    scheduleIdle();
  }

  /** Progresso offline: o idle roda em lote, no modo seguro, pelo tempo que o jogador ficou fora. */
  function catchUp(elapsedMs: number) {
    const { game, log } = get();
    if (!game || !game.idle.active || game.status !== 'playing') return;
    const actions = offlineActions(elapsedMs);
    if (actions <= 0) return;
    const run = runIdle(game, game.idle, { maxActions: actions, safe: true });
    const report = idleReport(game, run);
    const duration = formatDuration(elapsedMs);
    const lines = describeIdleReport(report);
    let state = run.state;
    if (run.stop) state = setIdleSettings(state, { active: false });
    const summary: LogEntry[] = [
      { id: nextLogId++, kind: 'system', text: `Enquanto você estava fora (${duration}):` },
      ...lines.map((text): LogEntry => ({ id: nextLogId++, kind: 'reward', text })),
    ];
    set({
      game: state,
      log: trim([...log, ...toLog(run.events).slice(-60), ...summary]),
      awayReport: { duration, lines },
      idlePause: run.stop?.text ?? null,
    });
    persist(null);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        stopIdleLoop();
        return;
      }
      const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
      hiddenAt = null;
      if (away >= AWAY_MIN_MS) catchUp(away);
      scheduleIdle();
    });
  }

  return {
    screen: 'loading',
    runs: [],
    history: [],
    profile: null,
    persistent: null,
    notice: null,
    draft: emptyDraft(),
    adventureId: 'mundo',
    difficulty: 'normal',
    heirloomId: null,
    runId: null,
    runCreatedAt: null,
    game: null,
    log: [],
    idlePause: null,
    awayReport: null,

    init: async () => {
      try {
        const persistent = await storage.requestPersistence();
        await refresh();
        set({ persistent, screen: 'home' });
      } catch (error) {
        set({
          screen: 'home',
          notice: {
            kind: 'error',
            text: `Não foi possível abrir os saves deste navegador: ${(error as Error).message}`,
          },
        });
      }
    },

    newRun: () => set({ screen: 'creating', draft: emptyDraft(), notice: null, heirloomId: null }),

    cancelCreation: () => set({ screen: 'home' }),

    setDraft: (draft) => set({ draft }),

    setAdventure: (adventureId) => set({ adventureId }),

    setDifficulty: (difficulty) => set({ difficulty }),

    setHeirloom: (heirloomId) => set({ heirloomId }),

    buyLegacy: async (upgradeId) => {
      try {
        await saveQueue;
        const profile = (await storage.getProfile()) ?? newProfile(now());
        const updated = buyUpgrade(profile, upgradeId);
        await enqueue(() => storage.saveProfile(updated));
        set({ profile: updated });
      } catch (error) {
        set({ notice: { kind: 'error', text: (error as Error).message } });
      }
    },

    startGame: () => {
      const result = createCharacter(get().draft);
      if (!result.ok) return;
      const { profile, adventureId, difficulty, heirloomId } = get();
      let started;
      try {
        started = startRun(result.character, Date.now(), adventureId, profile, {
          difficulty,
          heirloomId,
        });
      } catch (error) {
        set({ notice: { kind: 'error', text: (error as Error).message } });
        return;
      }
      const { state, events } = started;
      const createdAt = now();
      set({
        screen: 'playing',
        runId: crypto.randomUUID(),
        runCreatedAt: createdAt,
        game: state,
        log: toLog(events),
        notice: null,
        idlePause: null,
        awayReport: null,
      });
      persist(null);
      void enqueue(async () => {
        const stored = (await storage.getProfile()) ?? newProfile(createdAt);
        const updated = {
          ...stored,
          totals: { ...stored.totals, runsStarted: stored.totals.runsStarted + 1 },
          heirlooms: stored.heirlooms.filter(
            (h) => started.profile?.heirlooms.some((k) => k.id === h.id) ?? true,
          ),
        };
        await storage.saveProfile(updated);
        set({ profile: updated, heirloomId: null });
      });
    },

    continueRun: async (id) => {
      try {
        await saveQueue;
        const { record, restoredFromSnapshot } = await storage.loadRun(id);
        set({
          screen: 'playing',
          runId: record.id,
          runCreatedAt: record.createdAt,
          game: record.state,
          log: fromSaved(record.log),
          notice: restoredFromSnapshot
            ? { kind: 'info', text: 'O save estava danificado; restauramos o autosave anterior.' }
            : null,
          idlePause: null,
          awayReport: null,
        });
        catchUp(Date.now() - Date.parse(record.updatedAt));
        scheduleIdle();
      } catch (error) {
        set({
          notice: {
            kind: 'error',
            text: `Não foi possível carregar a jornada: ${(error as Error).message}`,
          },
        });
      }
    },

    deleteRun: async (id) => {
      await enqueue(() => storage.deleteRun(id));
      await refresh();
    },

    act: (actionId) => {
      const { game, log } = get();
      if (!game) return;
      const view = allActions(game).find((a) => a.id === actionId);
      if (!view || view.locked) return;
      const { state, events } = step(game, view.action);
      const echo: LogEntry = { id: nextLogId++, kind: 'choice', text: view.label };
      set({ game: state, log: trim([...log, echo, ...toLog(events)]) });
      persist(game);
    },

    setIdle: (patch) => {
      const { game } = get();
      if (!game) return;
      if (patch.active) idleGuard = new RepeatGuard();
      set({ game: setIdleSettings(game, patch), idlePause: patch.active ? null : get().idlePause });
      persist(null);
      scheduleIdle();
    },

    dismissAway: () => set({ awayReport: null }),

    goHome: async () => {
      stopIdleLoop();
      await saveQueue;
      await refresh();
      set({
        screen: 'home',
        game: null,
        runId: null,
        runCreatedAt: null,
        log: [],
        idlePause: null,
        awayReport: null,
      });
    },

    exportBackup: async () => {
      await saveQueue;
      return storage.exportAll(now());
    },

    importBackup: async (text) => {
      try {
        const { backup, problems } = parseBackup(text);
        await saveQueue;
        const result = await storage.importAll(backup);
        await refresh();
        const summary =
          `Backup importado: ${result.runs} jornada(s) em andamento e ` +
          `${result.history} no Salão dos Heróis.`;
        set({
          notice: problems.length
            ? { kind: 'error', text: `${summary} Ignoradas: ${problems.join(' ')}` }
            : { kind: 'info', text: summary },
        });
      } catch (error) {
        set({ notice: { kind: 'error', text: (error as Error).message } });
      }
    },

    dismissNotice: () => set({ notice: null }),
  };
});
