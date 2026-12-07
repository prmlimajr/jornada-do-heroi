import { create } from 'zustand';
import {
  allActions,
  createCharacter,
  describeEvent,
  emptyDraft,
  makeRunRecord,
  newGame,
  newProfile,
  parseBackup,
  recordEnding,
  step,
  summarizeRun,
} from '@jornada/engine';
import type {
  Backup,
  CharacterDraft,
  GameEvent,
  GameState,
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
  runId: string | null;
  runCreatedAt: string | null;
  game: GameState | null;
  log: LogEntry[];

  init: () => Promise<void>;
  newRun: () => void;
  cancelCreation: () => void;
  setDraft: (draft: CharacterDraft) => void;
  setAdventure: (adventureId: string) => void;
  startGame: () => void;
  continueRun: (id: string) => Promise<void>;
  deleteRun: (id: string) => Promise<void>;
  /** Executa uma das ações de `allActions` (cena, combate ou inventário) pelo id. */
  act: (actionId: string) => void;
  goHome: () => Promise<void>;
  exportBackup: () => Promise<Backup>;
  importBackup: (text: string) => Promise<void>;
  dismissNotice: () => void;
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

const toLog = (events: GameEvent[]): LogEntry[] =>
  events.map((event) => ({ id: nextLogId++, kind: kindOf(event), text: describeEvent(event) }));

const fromSaved = (lines: LogLine[]): LogEntry[] =>
  lines.map((line) => ({ id: nextLogId++, kind: line.kind as LogKind, text: line.text }));

const now = () => new Date().toISOString();

/** Gravações em fila, na ordem em que acontecem. */
let saveQueue: Promise<void> = Promise.resolve();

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
      await storage.saveProfile(recordEnding(profile, game));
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
    runId: null,
    runCreatedAt: null,
    game: null,
    log: [],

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

    newRun: () => set({ screen: 'creating', draft: emptyDraft(), notice: null }),

    cancelCreation: () => set({ screen: 'home' }),

    setDraft: (draft) => set({ draft }),

    setAdventure: (adventureId) => set({ adventureId }),

    startGame: () => {
      const result = createCharacter(get().draft);
      if (!result.ok) return;
      const { state, events } = newGame(result.character, Date.now(), get().adventureId);
      const createdAt = now();
      set({
        screen: 'playing',
        runId: crypto.randomUUID(),
        runCreatedAt: createdAt,
        game: state,
        log: toLog(events),
        notice: null,
      });
      persist(null);
      void enqueue(async () => {
        const profile = (await storage.getProfile()) ?? newProfile(createdAt);
        await storage.saveProfile({
          ...profile,
          totals: { ...profile.totals, runsStarted: profile.totals.runsStarted + 1 },
        });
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
        });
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
      set({ game: state, log: [...log, echo, ...toLog(events)] });
      persist(game);
    },

    goHome: async () => {
      await saveQueue;
      await refresh();
      set({ screen: 'home', game: null, runId: null, runCreatedAt: null, log: [] });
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
