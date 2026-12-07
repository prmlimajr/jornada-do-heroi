import { DIFFICULTIES, adventureTitle, availableActions, legacyBreakdown } from '@jornada/engine';
import type { ActionView, GameState } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import { ChoicePanel, type ChoiceOption } from './ChoicePanel';
import { CombatPanel } from './CombatPanel';
import { AwayPanel, IdleBar } from './IdlePanel';
import { LevelUpPanel } from './LevelUpPanel';
import { LogPanel } from './LogPanel';

function toOption(view: ActionView): ChoiceOption {
  const option: ChoiceOption = { id: view.id, label: view.label, disabled: view.locked };
  if (view.detail) option.detail = view.detail;
  return option;
}

function LegacySummary({ game }: { game: GameState }) {
  const legacy = legacyBreakdown(game);
  return (
    <div className="legacy-summary">
      <h3>Legado: +{legacy.total} ponto(s)</h3>
      <ul>
        {legacy.lines.map((l) => (
          <li key={l.label}>
            {l.label}: {l.points}
          </li>
        ))}
        {legacy.multiplier !== 1 && (
          <li>
            Dificuldade {DIFFICULTIES[game.difficulty].label}: ×{legacy.multiplier}
          </li>
        )}
      </ul>
      <p className="muted">Gaste os pontos na tela inicial, em Legado.</p>
    </div>
  );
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
        {game.dungeon && !game.world && (
          <>
            <dt>Masmorras</dt>
            <dd>{game.dungeon.depth}</dd>
          </>
        )}
        {game.world && (
          <>
            <dt>Nível</dt>
            <dd>{game.character.level}</dd>
            <dt>Regiões visitadas</dt>
            <dd>{game.world.visited.length}</dd>
            <dt>Expedições</dt>
            <dd>{game.world.expeditions}</dd>
            <dt>Missões entregues</dt>
            <dd>{game.world.questsDone}</dd>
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
      <LegacySummary game={game} />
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

const isTrade = (id: string) => id.startsWith('comprar:') || id.startsWith('vender:');

/** Na loja, compra e venda viram duas listas; o resto (voltar) fica nas escolhas numeradas. */
function SceneChoices({ game, onChoose }: { game: GameState; onChoose: (id: string) => void }) {
  const options = availableActions(game).map(toOption);
  const trade = options.filter((o) => isTrade(o.id));
  if (trade.length === 0) return <ChoicePanel choices={options} onChoose={onChoose} />;
  const groups = [
    { title: 'Comprar', items: trade.filter((o) => o.id.startsWith('comprar:')) },
    { title: 'Vender', items: trade.filter((o) => o.id.startsWith('vender:')) },
  ];
  return (
    <>
      <div className="shop">
        {groups.map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3>{g.title}</h3>
            {g.items.length === 0 ? (
              <p className="muted">Nada para vender.</p>
            ) : (
              <ul className="shop-list">
                {g.items.map((o) => (
                  <li key={o.id}>
                    <button type="button" disabled={o.disabled} onClick={() => onChoose(o.id)}>
                      {o.label.replace(/^(Comprar|Vender) /, '')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <ChoicePanel choices={options.filter((o) => !isTrade(o.id))} onChoose={onChoose} />
    </>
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
      <AwayPanel />
      <LogPanel entries={log} />
      {game.status === 'playing' ? (
        <>
          <IdleBar game={game} />
          <CombatPanel game={game} />
          {game.pendingChoices.length > 0 && !game.combat ? (
            <LevelUpPanel game={game} onChoose={act} />
          ) : (
            <SceneChoices game={game} onChoose={act} />
          )}
        </>
      ) : (
        <EndPanel game={game} onNewRun={newRun} onHome={() => void goHome()} />
      )}
    </>
  );
}
