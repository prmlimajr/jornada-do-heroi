import {
  DAMAGE_TYPE_NAMES,
  getMonster,
  healthLabel,
  heroDefense,
  isMonsterKnown,
} from '@jornada/engine';
import type { DamageType, GameState } from '@jornada/engine';

function knownFacts(game: GameState, monsterId: string): string | null {
  const facts = game.bestiary[monsterId] ?? [];
  const pick = (prefix: string) =>
    facts
      .filter((f) => f.startsWith(prefix))
      .map((f) => DAMAGE_TYPE_NAMES[f.slice(prefix.length) as DamageType]);
  const weak = pick('fraco:');
  const resist = pick('resiste:');
  const parts = [];
  if (weak.length) parts.push(`vulnerável a ${weak.join(', ')}`);
  if (resist.length) parts.push(`resiste a ${resist.join(', ')}`);
  return parts.length ? parts.join(' · ') : null;
}

export function CombatPanel({ game }: { game: GameState }) {
  const combat = game.combat;
  if (!combat) return null;

  return (
    <div className="combat-panel" aria-label="Combate">
      <div className="combat-header">
        <strong>Combate · rodada {combat.round}</strong>
        <span>
          Sua Defesa {heroDefense(game)}
          {combat.heroDefending && ' (defendendo)'}
        </span>
      </div>
      <ul className="enemies">
        {combat.enemies.map((enemy) => {
          const down = enemy.hp <= 0;
          const examined = isMonsterKnown(game, enemy.monsterId);
          const facts = knownFacts(game, enemy.monsterId);
          return (
            <li key={enemy.id} className={down ? 'down' : ''}>
              <span className="enemy-name">
                {enemy.name.charAt(0).toUpperCase() + enemy.name.slice(1)}
              </span>
              <span className={`distance ${enemy.distance}`}>{enemy.distance}</span>
              <span className="enemy-health">
                {examined && !down ? `PV ${enemy.hp}/${enemy.maxHp}` : healthLabel(enemy)}
              </span>
              {examined && !down && (
                <span className="enemy-defense">Defesa {getMonster(enemy.monsterId)?.defense}</span>
              )}
              {facts && !down && <span className="enemy-facts">{facts}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
