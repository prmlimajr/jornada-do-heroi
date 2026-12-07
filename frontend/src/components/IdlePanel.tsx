import { IDLE_PROFILES, IDLE_SPEEDS, type GameState, type IdleStyle } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';

const STYLES = Object.keys(IDLE_PROFILES) as IdleStyle[];

/** Barra da auto-exploração: liga/pausa, estilo, velocidade e o que o herói decide sozinho. */
export function IdleBar({ game }: { game: GameState }) {
  const setIdle = useGameStore((s) => s.setIdle);
  const pause = useGameStore((s) => s.idlePause);
  const { idle } = game;
  const profile = IDLE_PROFILES[idle.style];

  return (
    <section className={`idle-bar${idle.active ? ' running' : ''}`} aria-label="Auto-exploração">
      <div className="idle-row">
        <button
          type="button"
          className={`btn ${idle.active ? '' : 'btn-primary'}`}
          aria-pressed={idle.active}
          onClick={() => setIdle({ active: !idle.active })}
        >
          {idle.active ? '⏸ Pausar' : '▶ Auto-explorar'}
        </button>
        <label>
          Estilo{' '}
          <select
            value={idle.style}
            onChange={(e) => setIdle({ style: e.target.value as IdleStyle })}
          >
            {STYLES.map((s) => (
              <option key={s} value={s}>
                {IDLE_PROFILES[s].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Velocidade{' '}
          <select
            value={idle.speedMs}
            onChange={(e) => setIdle({ speedMs: Number(e.target.value) })}
          >
            {IDLE_SPEEDS.map((s) => (
              <option key={s.ms} value={s.ms}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="idle-row idle-options">
        <label>
          <input
            type="checkbox"
            checked={idle.autoLevelUp}
            onChange={(e) => setIdle({ autoLevelUp: e.target.checked })}
          />{' '}
          Escolher poderes sozinho
        </label>
        {game.world && (
          <label>
            <input
              type="checkbox"
              checked={idle.travel}
              onChange={(e) => setIdle({ travel: e.target.checked })}
            />{' '}
            Viajar sozinho para a próxima região
          </label>
        )}
      </div>
      <p className="idle-status muted">
        {idle.active
          ? `Explorando sozinho. ${profile.description}`
          : (pause ?? 'Ligue a auto-exploração e o herói segue sozinho, até fora do jogo.')}
      </p>
    </section>
  );
}

/** "Enquanto você estava fora...": o resumo do progresso offline. */
export function AwayPanel() {
  const report = useGameStore((s) => s.awayReport);
  const dismiss = useGameStore((s) => s.dismissAway);
  if (!report) return null;
  return (
    <section className="away-panel" aria-label="Enquanto você estava fora">
      <h2>Enquanto você estava fora ({report.duration})</h2>
      <ul>
        {report.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <button type="button" className="btn btn-primary" onClick={dismiss} autoFocus>
        Continuar
      </button>
    </section>
  );
}
