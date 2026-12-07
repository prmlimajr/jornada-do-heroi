import { MAX_QUESTS, getRegion } from '@jornada/engine';
import type { GameState, Quest } from '@jornada/engine';

function QuestItem({ quest }: { quest: Quest }) {
  const where = getRegion(quest.regionId);
  const destination = quest.deliverTo ? getRegion(quest.deliverTo) : undefined;
  return (
    <li className={quest.done ? 'quest quest-done' : 'quest'}>
      <strong>{quest.title}</strong>
      <span className="quest-status">
        {quest.done
          ? 'Cumprida: entregue numa taverna.'
          : quest.goal > 1
            ? `${quest.progress} de ${quest.goal}`
            : destination
              ? `Levar até ${destination.city.name}`
              : `Em ${where?.name ?? quest.regionId}`}
      </span>
      <p>{quest.text}</p>
      <p className="muted">
        Recompensa: {quest.reward.gold} PO e {quest.reward.xp} XP · ND {quest.nd}
      </p>
    </li>
  );
}

/** Diário de missões: as aceitas (com progresso) e quantas já foram entregues. */
export function QuestPanel({ game }: { game: GameState }) {
  const world = game.world;
  if (!world) return <p className="muted">Esta aventura não tem missões.</p>;
  return (
    <div className="quest-log">
      <h3>Missões</h3>
      <p className="muted">
        {world.quests.length} de {MAX_QUESTS} aceitas · {world.questsDone} entregue
        {world.questsDone === 1 ? '' : 's'}
      </p>
      {world.quests.length === 0 ? (
        <p className="muted">Nenhuma missão aceita. O quadro da taverna tem pedidos de ajuda.</p>
      ) : (
        <ul className="quest-list">
          {world.quests.map((q) => (
            <QuestItem key={q.id} quest={q} />
          ))}
        </ul>
      )}
    </div>
  );
}
