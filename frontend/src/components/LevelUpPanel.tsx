import { levelUpActions } from '@jornada/engine';
import type { GameState } from '@jornada/engine';

interface Props {
  game: GameState;
  onChoose: (actionId: string) => void;
}

/** Escolhas da subida de nível: um poder entre os oferecidos, ou +1 num atributo. */
export function LevelUpPanel({ game, onChoose }: Props) {
  const pending = game.pendingChoices[0];
  if (!pending) return null;
  const options = levelUpActions(game);
  const attribute = pending.kind === 'attribute';

  return (
    <div className="levelup-panel" aria-label="Subida de nível">
      <h2>Nível {pending.level}!</h2>
      <p className="muted">
        {attribute
          ? 'Escolha um atributo para aumentar em +1.'
          : 'Escolha um poder novo. Os outros podem aparecer de novo nos próximos níveis.'}
      </p>
      <div className={attribute ? 'levelup-attrs' : 'levelup-powers'}>
        {options.map((view, i) => (
          <button
            key={view.id}
            type="button"
            className="card"
            onClick={() => onChoose(view.id)}
            autoFocus={i === 0}
          >
            <strong>{view.label}</strong>
            {view.detail && <span>{view.detail}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
