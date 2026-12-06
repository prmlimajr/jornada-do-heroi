import { useEffect } from 'react';
import { previewCharacter } from '@jornada/engine';
import { CharacterSheet } from './components/CharacterSheet';
import { SidePanel } from './components/SidePanel';
import { GameView } from './components/GameView';
import { HomeScreen } from './components/HomeScreen';
import { CharacterCreation } from './creation/CharacterCreation';
import { useGameStore } from './state/gameStore';

function Notice() {
  const notice = useGameStore((s) => s.notice);
  const dismiss = useGameStore((s) => s.dismissNotice);
  if (!notice) return null;
  return (
    <div className={`notice notice-${notice.kind}`} role="status">
      <span>{notice.text}</span>
      <button type="button" className="btn btn-small" onClick={dismiss} aria-label="Fechar aviso">
        ×
      </button>
    </div>
  );
}

export function App() {
  const screen = useGameStore((s) => s.screen);
  const draft = useGameStore((s) => s.draft);
  const game = useGameStore((s) => s.game);
  const init = useGameStore((s) => s.init);
  const setDraft = useGameStore((s) => s.setDraft);
  const startGame = useGameStore((s) => s.startGame);
  const cancelCreation = useGameStore((s) => s.cancelCreation);
  const goHome = useGameStore((s) => s.goHome);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Jornada do Herói</h1>
        {screen === 'playing' && (
          <button type="button" className="btn btn-small" onClick={() => void goHome()}>
            Início <span className="muted">(salvo)</span>
          </button>
        )}
      </header>
      <Notice />
      {screen === 'loading' && <p className="muted">Abrindo os saves…</p>}
      {screen === 'home' && <HomeScreen />}
      {(screen === 'creating' || screen === 'playing') && (
        <main className="app-main">
          <section className="story" aria-label="História">
            {screen === 'playing' && game ? (
              <GameView game={game} />
            ) : (
              <CharacterCreation
                draft={draft}
                onChange={setDraft}
                onCreate={startGame}
                onCancel={cancelCreation}
              />
            )}
          </section>
          {screen === 'playing' && game ? (
            <SidePanel game={game} />
          ) : (
            <CharacterSheet character={previewCharacter(draft)} preview />
          )}
        </main>
      )}
    </div>
  );
}
