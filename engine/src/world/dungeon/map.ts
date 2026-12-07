import type { GameState } from '../../game/state';
import { capitalize } from './text';

/** Uma sala no mapa textual. Salas não visitadas aparecem só como a passagem que leva a elas. */
export interface MapNode {
  sceneId: string;
  /** Nome da sala, ou null se ainda não foi visitada. */
  name: string | null;
  /** Como se chega aqui a partir da sala de cima: "pela escada em caracol". */
  passage: string;
  current: boolean;
  /** Sala do chefe já descoberta. */
  boss: boolean;
  children: MapNode[];
}

const visited = (state: GameState, id: string | null) =>
  id !== null && (state.sceneVisits[id] ?? 0) > 0;

/**
 * Mapa da masmorra atual como árvore, a partir da entrada. Mostra as salas visitadas e as
 * saídas conhecidas delas; o que está além de uma saída não visitada fica oculto.
 */
export function dungeonMap(state: GameState): MapNode | null {
  const dungeon = state.dungeon;
  if (!dungeon) return null;
  const build = (index: number): MapNode => {
    const room = dungeon.rooms[index]!;
    const seen = visited(state, room.sceneId);
    const here = state.sceneId === room.sceneId || state.sceneId === room.gateId;
    return {
      sceneId: room.sceneId,
      name: seen ? capitalize(room.name) : null,
      passage: room.passage,
      current: here,
      boss: seen && room.kind === 'chefe',
      children: seen ? room.children.map(build) : [],
    };
  };
  return build(0);
}

/** Quantas salas da masmorra atual já foram visitadas, e o total. */
export function dungeonProgress(state: GameState): { visited: number; total: number } | null {
  const dungeon = state.dungeon;
  if (!dungeon) return null;
  return {
    visited: dungeon.rooms.filter((r) => visited(state, r.sceneId)).length,
    total: dungeon.rooms.length,
  };
}
