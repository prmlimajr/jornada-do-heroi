import { REGIONS, dungeonMap, dungeonProgress, getRegion } from '@jornada/engine';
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
function DungeonMap({ game }: { game: GameState }) {
  const map = dungeonMap(game);
  const progress = dungeonProgress(game);
  if (!map || !game.dungeon || !progress) return null;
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

/** Mapa-múndi: as regiões em ordem, com a faixa de nível e onde o herói está. */
function WorldMap({ game }: { game: GameState }) {
  const world = game.world;
  if (!world) return null;
  const here = getRegion(world.regionId);
  return (
    <div className="dungeon-map world-map">
      <h3>Mapa-múndi</h3>
      <p className="muted">
        {here ? `Você está em ${here.name}.` : ''} As estradas ligam cada região às vizinhas.
      </p>
      <ol className="world-regions">
        {REGIONS.map((r) => {
          const visited = world.visited.includes(r.id);
          const current = r.id === world.regionId;
          return (
            <li key={r.id} className={current ? 'map-current' : visited ? '' : 'map-unvisited'}>
              <span className="map-room">{visited ? r.name : `${r.name} (não visitada)`}</span>{' '}
              <span className="muted">
                níveis {r.levels[0]}–{r.levels[1]} · {r.city.name}
              </span>
              {current && <em className="map-here"> ← você está aqui</em>}
              {visited && <p className="region-text">{r.description}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Aba "Mapa": a masmorra atual (se houver) e o mapa-múndi (na jornada pelo mundo). */
export function MapPanel({ game }: { game: GameState }) {
  if (!game.dungeon && !game.world) {
    return <p className="muted">Esta aventura não tem mapa.</p>;
  }
  return (
    <>
      <DungeonMap game={game} />
      <WorldMap game={game} />
    </>
  );
}
