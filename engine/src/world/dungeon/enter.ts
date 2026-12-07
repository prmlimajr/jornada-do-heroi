import { getTheme } from '../../content/dungeons';
import { requireRegion } from '../../content/world/regions';
import type { Rng } from '../../core/rng';
import type { GameEvent } from '../../game/events';
import type { GameState } from '../../game/state';
import type { DungeonSpec } from '../../scenes/types';
import { cityId } from '../city';
import { regionNd } from '../quests';
import { leaveDungeon } from '../travel';
import { MAX_DUNGEON_ND, generateDungeon, type DungeonOptions } from './generate';

/**
 * Gera a próxima masmorra da jornada e a guarda no estado. Devolve a cena inicial.
 * ND: o pedido, ou o nível do herói na primeira, ou o da anterior + 1 (até nível + 1).
 * As flags, visitas e escolhas usadas da masmorra anterior são descartadas.
 *
 * No mundo, a masmorra usa os monstros da região, a saída leva de volta à cidade e uma
 * missão (`spec.quest`) fixa a seed, o tema, o nome e o ND.
 */
export function startDungeon(
  state: GameState,
  rng: Rng,
  spec: DungeonSpec,
  events: GameEvent[],
): string {
  const previous = state.dungeon;
  const depth = (previous?.depth ?? 0) + 1;
  const level = state.character.level;
  // Mais funda = ND + 1, mas sem passar do nível do herói + 1.
  const deeper = previous ? Math.min(previous.nd + 1, level + 1) : null;
  const world = state.world;
  let options: DungeonOptions;

  if (world) {
    const region = requireRegion(world.regionId);
    const quest = spec.quest ? world.quests.find((q) => q.id === spec.quest) : undefined;
    if (spec.quest && !quest?.dungeon) throw new Error(`Missão sem masmorra: ${spec.quest}`);
    world.inCity = false;
    world.road = null;
    world.expeditions += 1;
    const themeId = quest?.dungeon?.theme ?? spec.theme ?? rng.pick(region.dungeons).theme;
    const pool = region.dungeons.find((d) => d.theme === themeId);
    options = {
      seed: quest?.dungeon?.seed ?? rng.int(0, 2 ** 31 - 2),
      depth,
      nd: quest?.nd ?? spec.nd ?? deeper ?? regionNd(region, level),
      themeId,
      prefix: `m${world.expeditions}`,
      exit: { sceneId: cityId(region.id), label: `Voltar para ${region.city.name}` },
    };
    if (pool) options.pool = pool;
    if (quest?.dungeon) {
      options.name = quest.dungeon.name;
      options.quest =
        quest.kind === 'recuperar' && quest.dungeon.object
          ? { id: quest.id, kind: 'recuperar', object: quest.dungeon.object }
          : { id: quest.id, kind: 'limpar' };
    }
  } else {
    options = { seed: rng.int(0, 2 ** 31 - 2), depth, nd: spec.nd ?? deeper ?? level };
    if (spec.theme) options.themeId = spec.theme;
  }
  options.nd = Math.max(1, Math.min(MAX_DUNGEON_ND, options.nd));
  if (options.themeId && !getTheme(options.themeId)) {
    throw new Error(`Tema de masmorra desconhecido: ${options.themeId}`);
  }
  const dungeon = generateDungeon(options);

  leaveDungeon(state);
  state.dungeon = dungeon;
  events.push({ type: 'dungeon', name: dungeon.name, nd: dungeon.nd, depth });
  return dungeon.startSceneId;
}
