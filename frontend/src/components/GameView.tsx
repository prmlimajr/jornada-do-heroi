import { adventureTitle, availableActions } from '@jornada/engine';
import type { ActionView, GameState } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import { ChoicePanel, type ChoiceOption } from './ChoicePanel';
import { CombatPanel } from './CombatPanel';
import { LevelUpPanel } from './LevelUpPanel';
import { LogPanel } from './LogPanel';

function toOption(view: ActionView): ChoiceOption {
  const option: ChoiceOption = { id: view.id, label: view.label, disabled: view.locked };
  if (view.detail) option.detail = view.detail;
  return option;
}

interface EndPanelProps {
  game: GameState;
  onNewRun: () => void;
  onHome: () => void;
}

function EndPanel({ game, onNewRun, onHome }: EndPanelProps) {
  const victory = game.status === 'finished' && game.result === 'victory';
  const { stats } = game;
  return (
    <div className={`end-panel ${victory ? 'victory' : 'defeat'}`}>
      <h2>{victory ? 'Vitória!' : 'Fim da jornada'}</h2>
      {!victory && stats.deathCause && <p className="death-cause">Causa: {stats.deathCause}.</p>}
      <dl className="run-summary">
        <dt>Aventura</dt>
        <dd>{adventureTitle(game)}</dd>
        {game.dungeon && (
          <>
            <dt>Masmorras</dt>
            <dd>{game.dungeon.depth}</dd>
          </>
        )}
        <dt>Ações</dt>
        <dd>{game.turn}</dd>
        <dt>Locais visitados</dt>
        <dd>{Object.keys(game.sceneVisits).length}</dd>
        <dt>Combates vencidos</dt>
        <dd>{stats.combatsWon}</dd>
        <dt>Inimigos derrotados</dt>
        <dd>{stats.enemiesDefeated}</dd>
        <dt>XP</dt>
        <dd>{game.xp}</dd>
        <dt>Ouro</dt>
        <dd>{game.gold}</dd>
      </dl>
      <p className="muted">A jornada foi registrada no Salão dos Heróis.</p>
      <div className="end-actions">
        <button type="button" className="btn btn-primary" onClick={onNewRun} autoFocus>
          Nova jornada
        </button>
        <button type="button" className="btn" onClick={onHome}>
          Voltar ao início
        </button>
      </div>
    </div>
  );
}

export function GameView({ game }: { game: GameState }) {
  const log = useGameStore((s) => s.log);
  const act = useGameStore((s) => s.act);
  const newRun = useGameStore((s) => s.newRun);
  const goHome = useGameStore((s) => s.goHome);

  return (
    <>
      <p className="adventure-title">{adventureTitle(game)}</p>
      <LogPanel entries={log} />
      {game.status === 'playing' ? (
        <>
          <CombatPanel game={game} />
          {game.pendingChoices.length > 0 && !game.combat ? (
            <LevelUpPanel game={game} onChoose={act} />
          ) : (
            <ChoicePanel choices={availableActions(game).map(toOption)} onChoose={act} />
          )}
        </>
      ) : (
        <EndPanel game={game} onNewRun={newRun} onHome={() => void goHome()} />
      )}
    </>
  );
}
