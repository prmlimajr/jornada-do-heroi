import { rulesOf } from '../meta/difficulty';
import { requireRegion } from '../content/world/regions';
import { ROAD_EVENTS } from '../content/tables/road';
import { lootTableForNd } from '../content/tables/loot';
import type { Rng } from '../core/rng';
import type { GameEvent } from '../game/events';
import type { GameState } from '../game/state';
import type { EncounterEnemy, Scene } from '../scenes/types';
import { buildEncounter, COMBAT_BUDGET, describeEnemies, weighted } from './dungeon/generate';
import { cityId } from './city';
import { deliverQuests, generateOffers, regionNd } from './quests';
import type { Region } from './types';

/** O que um evento de estrada recebe. As cenas devem terminar levando a `arrival`. */
export interface RoadContext {
  rng: Rng;
  /** Região de destino (os perigos são os de lá). */
  region: Region;
  nd: number;
  /** Cena da cidade de destino. */
  arrival: string;
  /** Id de uma cena do evento: "estrada.<nome>". */
  scene: (name: string) => string;
  /** CD dos testes (12 + ND), com um ajuste opcional. */
  dc: (extra?: number) => number;
  hazard: () => string;
  lootTable: string;
  xp: number;
  /** Encontro com os monstros da estrada do destino. */
  encounter: (budget: number) => EncounterEnemy[];
  describe: (enemies: readonly EncounterEnemy[]) => string;
  combatBudget: number;
}

/** Evento de estrada: devolve as cenas (a primeira é a de entrada) ou só um texto. */
export interface RoadEvent {
  id: string;
  weight: number;
  build: (ctx: RoadContext) => Scene[] | string;
}

/** Sai da masmorra atual (se houver), descartando flags, escolhas e visitas dela. */
export function leaveDungeon(state: GameState): void {
  const dungeon = state.dungeon;
  if (!dungeon) return;
  const prefix = `${dungeon.id}.`;
  for (const flag of Object.keys(state.flags)) {
    if (flag.startsWith(prefix)) delete state.flags[flag];
  }
  for (const id of Object.keys(state.sceneVisits)) {
    if (id.startsWith(prefix)) delete state.sceneVisits[id];
  }
  state.usedChoices = state.usedChoices.filter((key) => !key.startsWith(prefix));
  state.dungeon = null;
}

/** Começa a viagem para a cidade de uma região. Devolve a cena seguinte (evento ou cidade). */
export function startTravel(state: GameState, rng: Rng, to: string, events: GameEvent[]): string {
  const world = state.world;
  if (!world) throw new Error('Viagens só existem na jornada pelo mundo.');
  const region = requireRegion(to);
  leaveDungeon(state);
  world.inCity = false;
  world.road = null;
  const arrival = cityId(region.id);
  const nd = regionNd(region, state.character.level);
  const ctx: RoadContext = {
    rng,
    region,
    nd,
    arrival,
    scene: (name) => `estrada.${name}`,
    dc: (extra = 0) => 12 + nd + extra,
    hazard: () => `${Math.max(1, Math.ceil(nd / 2))}d6`,
    lootTable: lootTableForNd(nd)?.id ?? 'nd-baixo',
    xp: 10 * nd,
    encounter: (budget) => buildEncounter(region.road, budget, rng, null),
    describe: describeEnemies,
    combatBudget: nd * COMBAT_BUDGET,
  };
  events.push({
    type: 'narration',
    text: `Você pega a estrada para ${region.city.name}, em ${region.name}.`,
  });
  const calm = rulesOf(state).calmRoads;
  const weight = (e: (typeof ROAD_EVENTS)[number]) =>
    e.id === 'tranquila' ? e.weight * calm : e.weight;
  const result = weighted(ROAD_EVENTS, weight, rng).build(ctx);
  if (typeof result === 'string') {
    events.push({ type: 'narration', text: result });
    return arrival;
  }
  world.road = { to: region.id, scenes: Object.fromEntries(result.map((s) => [s.id, s])) };
  return result[0]!.id;
}

/** Chegada à cidade: muda a região, conclui entregas e renova o quadro de missões. */
export function arrive(state: GameState, rng: Rng, regionId: string, events: GameEvent[]): void {
  const world = state.world;
  if (!world) return;
  const region = requireRegion(regionId);
  const first = !world.visited.includes(regionId);
  if (first || world.regionId !== regionId) {
    events.push({ type: 'region', name: region.name, levels: region.levels, first });
  }
  world.regionId = regionId;
  if (first) world.visited.push(regionId);
  world.inCity = true;
  world.road = null;
  leaveDungeon(state);
  deliverQuests(state, regionId, events);
  world.offers = generateOffers(state, rng);
}
