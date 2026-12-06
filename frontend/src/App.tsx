import { previewCharacter } from '@jornada/engine';
import { CharacterSheet } from './components/CharacterSheet';
import { GameView } from './components/GameView';
import { CharacterCreation } from './creation/CharacterCreation';
import { useGameStore } from './state/gameStore';

export function App() {
  const draft = useGameStore((s) => s.draft);
  const game = useGameStore((s) => s.game);
  const setDraft = useGameStore((s) => s.setDraft);
  const startGame = useGameStore((s) => s.startGame);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Jornada do Herói</h1>
      </header>
      <main className="app-main">
        <section className="story" aria-label="História">
          {game ? (
            <GameView game={game} />
          ) : (
            <CharacterCreation draft={draft} onChange={setDraft} onCreate={startGame} />
          )}
        </section>
        {game ? (
          <CharacterSheet character={game.character} xp={game.xp} gold={game.gold} />
        ) : (
          <CharacterSheet character={previewCharacter(draft)} preview />
        )}
      </main>
    </div>
  );
}
