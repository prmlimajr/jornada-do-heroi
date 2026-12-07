import type { Rng } from '../../core/rng';
import type { GameEvent } from '../../game/events';
import type { GameState } from '../../game/state';
import type { DungeonSpec } from '../../scenes/types';
import { MAX_DUNGEON_ND, generateDungeon } from './generate';

/**
 * Gera a próxima masmorra da jornada e a guarda no estado. Devolve a cena inicial.
 * ND: o pedido, ou o nível do herói na primeira, ou o da anterior + 1 (até nível + 1).
 * As flags e escolhas usadas da masmorra anterior são descartadas.
 */
export function startDungeon(
  state: GameState,
  rng: Rng,
  spec: DungeonSpec,
  events: GameEvent[],
): string {
  const previous = state.dungeon;
  const depth = (previous?.depth ?? 0) + 1;
  // Mais funda = ND + 1, mas sem passar do nível do herói + 1.
  const level = state.character.level;
  const wanted = spec.nd ?? (previous ? Math.min(previous.nd + 1, level + 1) : level);
  const options: Parameters<typeof generateDungeon>[0] = {
    seed: rng.int(0, 2 ** 31 - 2),
    depth,
    nd: Math.max(1, Math.min(MAX_DUNGEON_ND, wanted)),
  };
  if (spec.theme) options.themeId = spec.theme;
  const dungeon = generateDungeon(options);

  if (previous) {
    const prefix = `${previous.id}.`;
    for (const flag of Object.keys(state.flags)) {
      if (flag.startsWith(prefix)) delete state.flags[flag];
    }
    state.usedChoices = state.usedChoices.filter((key) => !key.startsWith(prefix));
  }
  state.dungeon = dungeon;
  events.push({ type: 'dungeon', name: dungeon.name, nd: dungeon.nd, depth });
  return dungeon.startSceneId;
}
