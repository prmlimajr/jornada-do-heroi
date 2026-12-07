import { dungeonMap, dungeonProgress } from '@jornada/engine';
import type { GameState, MapNode } from '@jornada/engine';

function MapItem({ node }: { node: MapNode }) {
  return (
    <li className={node.current ? 'map-current' : undefined}>
      {node.name ? (
        <span className="map-room">
          {node.name}
          {node.boss && <span className="map-boss"> (chefe)</span>}
        </span>
      ) : (
        <span className="map-unknown">? {node.passage}</span>
      )}
      {node.current && <em className="map-here"> ← você está aqui</em>}
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <MapItem key={child.sceneId} node={child} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Mapa textual da masmorra: salas visitadas e as saídas conhecidas de cada uma. */
export function MapPanel({ game }: { game: GameState }) {
  const map = dungeonMap(game);
  const progress = dungeonProgress(game);
  if (!map || !game.dungeon || !progress) {
    return <p className="muted">Esta aventura não tem mapa.</p>;
  }
  return (
    <div className="dungeon-map">
      <h3>{game.dungeon.name}</h3>
      <p className="muted">
        Masmorra {game.dungeon.depth} · ND {game.dungeon.nd} · {progress.visited} de{' '}
        {progress.total} salas visitadas
      </p>
      <ul className="map-tree">
        <MapItem node={map} />
      </ul>
    </div>
  );
}
