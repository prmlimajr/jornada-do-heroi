import { create } from 'zustand';
import {
  availableChoices,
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
  choose: (choiceId: string) => void;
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
      return 'reward';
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

  choose: (choiceId) => {
    const { game, log } = get();
    if (!game) return;
    const choice = availableChoices(game).find((c) => c.id === choiceId);
    if (!choice || choice.locked) return;
    const { state, events } = step(game, { type: 'choose', choiceId });
    const echo: LogEntry = { id: nextLogId++, kind: 'choice', text: choice.label };
    set({ game: state, log: [...log, echo, ...toLog(events)] });
  },

  reset: () => set({ draft: emptyDraft(), game: null, log: [] }),
}));
