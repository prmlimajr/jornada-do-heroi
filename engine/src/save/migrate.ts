import { getClass } from '../content/classes';
import { getTheme } from '../content/dungeons';
import { getItem } from '../content/items';
import { getMonster } from '../content/monsters';
import { getPower } from '../content/powers';
import { getRace } from '../content/races';
import { validateScenes } from '../scenes/validate';
import { findScene } from '../game/step';
import { getRegion } from '../content/world/regions';
import { isCityScene } from '../world/city';
import { SAVE_VERSION, type GameState } from '../game/state';
import { IDLE_PROFILES } from '../idle/types';
import { isDifficulty } from '../meta/difficulty';

export class SaveError extends Error {
  override name = 'SaveError';
}

/** Leva um GameState cru da versão N para N+1. Recebe e devolve objetos JSON. */
export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * Migrações do GameState. `MIGRATIONS[i]` leva da versão i+1 para i+2.
 * Ao mudar o formato do GameState: incremente SAVE_VERSION (game/state.ts), adicione a
 * migração aqui e um teste em migrate.test.ts.
 */
export const MIGRATIONS: readonly Migration[] = [
  // 1 → 2 (fase 5): inventário e equipamento. Os kits ficam congelados aqui, como eram na fase 5.
  (data) => {
    const kits: Record<string, { items: [string, number][]; equip: Record<string, string> }> = {
      guerreiro: {
        items: [
          ['espada-longa', 1],
          ['azagaia', 1],
          ['camisao-de-cota', 1],
          ['pocao-de-cura', 1],
          ['racao', 2],
        ],
        equip: { melee: 'espada-longa', ranged: 'azagaia', armor: 'camisao-de-cota' },
      },
      ladino: {
        items: [
          ['espada-curta', 1],
          ['arco-curto', 1],
          ['couro-batido', 1],
          ['adaga', 1],
          ['pocao-de-cura', 1],
          ['racao', 2],
        ],
        equip: { melee: 'espada-curta', ranged: 'arco-curto', armor: 'couro-batido' },
      },
      arcanista: {
        items: [
          ['bordao', 1],
          ['besta-leve', 1],
          ['pocao-de-cura', 1],
          ['tonico-arcano', 1],
          ['racao', 2],
        ],
        equip: { melee: 'bordao', ranged: 'besta-leve' },
      },
    };
    const character = { ...(data.character as Record<string, unknown>) };
    const kit = kits[String(character.classId)] ?? { items: [], equip: {} };
    character.inventory = kit.items.map(([itemId, qty]) => ({ itemId, qty }));
    character.equipment = { melee: null, ranged: null, armor: null, shield: null, ...kit.equip };
    return { ...data, character };
  },
  // 2 → 3 (fase 6): poderes escolhidos, escolhas de nível pendentes e proteção em combate.
  (data) => {
    const character = { ...(data.character as Record<string, unknown>), powers: [] };
    const combat = data.combat as Record<string, unknown> | null;
    return {
      ...data,
      character,
      pendingChoices: [],
      combat: combat ? { ...combat, heroWard: 0 } : null,
    };
  },
  // 3 → 4 (fase 7): masmorra procedural atual.
  (data) => ({ ...data, dungeon: null }),
  // 4 → 5 (fase 8): mapa-múndi. Jornadas antigas continuam sem mundo.
  (data) => ({ ...data, world: null }),
  // 5 → 6 (fase 9): ajustes do idle, desligado.
  (data) => ({
    ...data,
    idle: { active: false, style: 'equilibrada', autoLevelUp: false, travel: false, speedMs: 700 },
  }),
  // 6 → 7 (fase 10): dificuldade (as jornadas antigas eram Normal, sem o resgate) e estatísticas
  // de chefes e resgates. Como a regra de resgate não existia, conta como já usada.
  (data) => ({
    ...data,
    difficulty: 'normal',
    stats: { ...(data.stats as Record<string, unknown>), bossesDefeated: 0, rescues: 1 },
  }),
];

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Aplica as migrações necessárias e devolve o estado na versão atual. */
export function migrateState(
  raw: unknown,
  migrations: readonly Migration[] = MIGRATIONS,
  target: number = SAVE_VERSION,
): GameState {
  if (!isObject(raw)) throw new SaveError('Save inválido: não é um objeto.');
  const version = raw.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveError('Save inválido: versão ausente.');
  }
  if (version > target) {
    throw new SaveError(
      `Este save é de uma versão mais nova do jogo (${version}; o jogo está na ${target}).`,
    );
  }
  let data: Record<string, unknown> = structuredCopy(raw);
  for (let v = version; v < target; v++) {
    const migration = migrations[v - 1];
    if (!migration) throw new SaveError(`Falta a migração da versão ${v} para ${v + 1}.`);
    data = { ...migration(data), version: v + 1 };
  }
  checkShape(data);
  return data as unknown as GameState;
}

const structuredCopy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** Confere os campos essenciais. Não é exaustivo: pega saves truncados ou de outro jogo. */
function checkShape(d: Record<string, unknown>): void {
  const fail = (field: string) => {
    throw new SaveError(`Save inválido: campo "${field}" ausente ou errado.`);
  };
  const c = d.character;
  if (!isObject(c)) return fail('character');
  for (const key of ['name', 'raceId', 'classId'] as const) {
    if (typeof c[key] !== 'string') fail(`character.${key}`);
  }
  for (const key of ['level', 'hp', 'mp'] as const) {
    if (typeof c[key] !== 'number') fail(`character.${key}`);
  }
  if (!isObject(c.baseAttributes)) fail('character.baseAttributes');
  if (!Array.isArray(c.trainedSkills)) fail('character.trainedSkills');
  if (!Array.isArray(c.raceAttributeChoices)) fail('character.raceAttributeChoices');
  if (!Array.isArray(c.inventory)) fail('character.inventory');
  if (!Array.isArray(c.powers)) fail('character.powers');
  if (!Array.isArray(d.pendingChoices)) fail('pendingChoices');
  if (!isObject(c.equipment)) fail('character.equipment');
  if (!isObject(d.rng) || typeof d.rng.s !== 'number') fail('rng');
  for (const key of ['adventureId', 'sceneId', 'status'] as const) {
    if (typeof d[key] !== 'string') fail(key);
  }
  for (const key of ['xp', 'gold', 'turn'] as const) {
    if (typeof d[key] !== 'number') fail(key);
  }
  for (const key of ['sceneVisits', 'flags', 'bestiary', 'stats'] as const) {
    if (!isObject(d[key])) fail(key);
  }
  if (!Array.isArray(d.usedChoices)) fail('usedChoices');
  if (d.combat !== null && !isObject(d.combat)) fail('combat');
  if (d.dungeon !== null && !(isObject(d.dungeon) && isObject(d.dungeon.scenes))) fail('dungeon');
  if (d.world !== null && !(isObject(d.world) && Array.isArray(d.world.quests))) fail('world');
  if (!isDifficulty(d.difficulty)) fail('difficulty');
  const stats = d.stats;
  if (
    !isObject(stats) ||
    typeof stats.bossesDefeated !== 'number' ||
    typeof stats.rescues !== 'number'
  )
    fail('stats');
  const idle = d.idle;
  if (
    !isObject(idle) ||
    typeof idle.active !== 'boolean' ||
    !(typeof idle.style === 'string' && idle.style in IDLE_PROFILES) ||
    typeof idle.autoLevelUp !== 'boolean' ||
    typeof idle.travel !== 'boolean' ||
    typeof idle.speedMs !== 'number'
  )
    fail('idle');
}

/**
 * Confere se o save ainda bate com o conteúdo do jogo (cenas, raças, classes, monstros).
 * Devolve a lista de problemas; vazia = ok.
 */
export function checkContent(state: GameState): string[] {
  const problems: string[] = [];
  if (!getRace(state.character.raceId))
    problems.push(`Raça "${state.character.raceId}" não existe mais.`);
  if (!getClass(state.character.classId)) {
    problems.push(`Classe "${state.character.classId}" não existe mais.`);
  }
  if (!findScene(state, state.sceneId)) problems.push(`Cena "${state.sceneId}" não existe mais.`);
  for (const id of state.character.powers) {
    if (!getPower(id)) problems.push(`Poder "${id}" não existe mais.`);
  }
  for (const { itemId } of state.character.inventory) {
    if (!getItem(itemId)) problems.push(`Item "${itemId}" não existe mais.`);
  }
  if (state.dungeon) {
    if (!getTheme(state.dungeon.themeId)) {
      problems.push(`Tema de masmorra "${state.dungeon.themeId}" não existe mais.`);
    }
    // As cenas geradas ficam no save; confere se ainda batem com monstros, itens e tabelas.
    const sceneProblems = validateScenes(
      Object.values(state.dungeon.scenes),
      state.dungeon.startSceneId,
      state.dungeon.returnTo ? { external: isCityScene, requireEnding: false } : {},
    );
    problems.push(...sceneProblems.map((p) => `Masmorra salva: ${p}`));
  }
  const world = state.world;
  if (world) {
    for (const id of [world.regionId, ...world.visited]) {
      if (!getRegion(id)) problems.push(`Região "${id}" não existe mais.`);
    }
    for (const quest of [...world.quests, ...world.offers]) {
      if (quest.dungeon && !getTheme(quest.dungeon.theme)) {
        problems.push(`Tema de masmorra "${quest.dungeon.theme}" (missão) não existe mais.`);
      }
      for (const id of quest.hunt?.monsters ?? []) {
        if (!getMonster(id)) problems.push(`Monstro "${id}" (missão) não existe mais.`);
      }
      if (quest.deliverTo && !getRegion(quest.deliverTo)) {
        problems.push(`Região "${quest.deliverTo}" (missão) não existe mais.`);
      }
    }
    if (world.road) {
      const scenes = Object.values(world.road.scenes);
      const sceneProblems = validateScenes(scenes, scenes[0]?.id ?? '', {
        external: isCityScene,
        requireEnding: false,
      });
      problems.push(...sceneProblems.map((p) => `Viagem salva: ${p}`));
    }
  }
  for (const enemy of state.combat?.enemies ?? []) {
    if (!getMonster(enemy.monsterId))
      problems.push(`Monstro "${enemy.monsterId}" não existe mais.`);
  }
  return problems;
}

/** Migra e confere o conteúdo. Lança SaveError se o save não puder ser usado. */
export function loadState(raw: unknown): GameState {
  const state = migrateState(raw);
  const problems = checkContent(state);
  if (problems.length > 0) throw new SaveError(problems.join(' '));
  return state;
}
