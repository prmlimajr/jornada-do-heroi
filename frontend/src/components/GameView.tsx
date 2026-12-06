import { SKILLS, availableChoices, formatModifier, getAdventure } from '@jornada/engine';
import type { ChoiceView, GameState } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import { ChoicePanel, type ChoiceOption } from './ChoicePanel';
import { LogPanel } from './LogPanel';

function toOption(choice: ChoiceView): ChoiceOption {
  const option: ChoiceOption = { id: choice.id, label: choice.label, disabled: choice.locked };
  if (choice.check && !choice.locked) {
    const { skill, bonus, dc } = choice.check;
    option.detail = `${SKILLS[skill].name} ${formatModifier(bonus)}, CD ${dc}`;
  }
  return option;
}

function EndPanel({ game, onRestart }: { game: GameState; onRestart: () => void }) {
  const victory = game.status === 'finished' && game.result === 'victory';
  return (
    <div className={`end-panel ${victory ? 'victory' : 'defeat'}`}>
      <h2>{victory ? 'Vitória!' : 'Fim da jornada'}</h2>
      <p>
        {getAdventure(game.adventureId)?.name} · {game.turn} ações · {game.xp} XP · {game.gold}{' '}
        peças de ouro
      </p>
      <button type="button" className="btn btn-primary" onClick={onRestart} autoFocus>
        Criar outro herói
      </button>
    </div>
  );
}

export function GameView({ game }: { game: GameState }) {
  const log = useGameStore((s) => s.log);
  const choose = useGameStore((s) => s.choose);
  const reset = useGameStore((s) => s.reset);

  return (
    <>
      <p className="adventure-title">{getAdventure(game.adventureId)?.name}</p>
      <LogPanel entries={log} />
      {game.status === 'playing' ? (
        <ChoicePanel choices={availableChoices(game).map(toOption)} onChoose={choose} />
      ) : (
        <EndPanel game={game} onRestart={reset} />
      )}
    </>
  );
}
