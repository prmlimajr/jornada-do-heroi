import { create } from 'zustand';
import {
  availableActions,
  createCharacter,
  describeEvent,
  emptyDraft,
  newGame,
  step,
} from '@jornada/engine';
import type { CharacterDraft, GameEvent, GameState } from '@jornada/engine';
import type { LogEntry, LogKind } from '../components/LogPanel';

/**
 * Store fino: guarda o estado e repassa ações ao engine. Nenhuma regra de jogo aqui.
 */
interface GameStore {
  draft: CharacterDraft;
  game: GameState | null;
  log: LogEntry[];
  setDraft: (draft: CharacterDraft) => void;
  startGame: () => void;
  /** Executa uma das ações de `availableActions` pelo id. */
  act: (actionId: string) => void;
  reset: () => void;
}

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
    case 'combatStart':
    case 'combatEnd':
      return 'combat';
    case 'initiative':
    case 'adventureEnd':
      return 'system';
  }
}

const toLog = (events: GameEvent[]): LogEntry[] =>
  events.map((event) => ({ id: nextLogId++, kind: kindOf(event), text: describeEvent(event) }));

export const useGameStore = create<GameStore>((set, get) => ({
  draft: emptyDraft(),
  game: null,
  log: [],

  setDraft: (draft) => set({ draft }),

  startGame: () => {
    const result = createCharacter(get().draft);
    if (!result.ok) return;
    const { state, events } = newGame(result.character, Date.now());
    set({ game: state, log: toLog(events) });
  },

  act: (actionId) => {
    const { game, log } = get();
    if (!game) return;
    const view = availableActions(game).find((a) => a.id === actionId);
    if (!view || view.locked) return;
    const { state, events } = step(game, view.action);
    const echo: LogEntry = { id: nextLogId++, kind: 'choice', text: view.label };
    set({ game: state, log: [...log, echo, ...toLog(events)] });
  },

  reset: () => set({ draft: emptyDraft(), game: null, log: [] }),
}));
