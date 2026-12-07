import { describe, expect, it } from 'vitest';
import { THEMES, getTheme } from '../content/dungeons';
import { getItem } from '../content/items';
import { getMonster } from '../content/monsters';
import { QUEST_TEMPLATES } from '../content/world/quests';
import { REGIONS, START_REGION, getRegion } from '../content/world/regions';
import { Rng, createRngState } from '../core/rng';
import type { GameState } from '../game/state';
import { availableActions, findScene, newGame, step } from '../game/step';
import { testHero } from '../game/testing';
import { checkContent, loadState } from '../save/migrate';
import { validateScenes } from '../scenes/validate';
import type { Scene } from '../scenes/types';
import { CITY_PLACES, cityId, isCityScene } from './city';
import {
  BOSS_BUDGET,
  COMBAT_BUDGET,
  buildEncounter,
  generateDungeon,
  pickBoss,
} from './dungeon/generate';
import { MAX_QUESTS, regionNd } from './quests';
import type { Character } from '../character/types';

const worldOptions = { external: isCityScene, requireEnding: false };

const startWorld = (seed: number | string = 1, hero: Character = testHero()) =>
  newGame(hero, seed, 'mundo').state;

/** Escolhe a ação cujo id começa com `prefix` (falha se não houver). */
function act(state: GameState, prefix: string): GameState {
  const view = availableActions(state).find((a) => a.id.startsWith(prefix) && !a.locked);
  if (!view) {
    throw new Error(
      `Sem "${prefix}" em ${state.sceneId}: ${availableActions(state)
        .map((a) => a.id)
        .join(', ')}`,
    );
  }
  return step(state, view.action).state;
}

/** Resolve combates e escolhas de nível sempre com a primeira opção de ataque. */
function settle(state: GameState): GameState {
  for (let i = 0; i < 500 && state.status === 'playing'; i++) {
    if (!state.combat && state.pendingChoices.length === 0) break;
    const actions = availableActions(state);
    const pick =
      actions.find((a) => a.id.startsWith('attack') || a.id.startsWith('levelup')) ?? actions[0]!;
    state = step(state, pick.action).state;
  }
  return state;
}

describe('conteúdo: regiões', () => {
  it('5 regiões em faixas de 4 níveis, de 1 a 20, ligadas nos dois sentidos', () => {
    expect(REGIONS.map((r) => r.levels)).toEqual([
      [1, 4],
      [5, 8],
      [9, 12],
      [13, 16],
      [17, 20],
    ]);
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
    expect(getRegion(START_REGION)).toBeDefined();
    for (const region of REGIONS) {
      for (const id of region.neighbors) {
        expect(getRegion(id)?.neighbors, `${region.id} → ${id}`).toContain(region.id);
      }
    }
  });

  it.each(REGIONS)(
    '$name: loja, missões, caças e estrada usam itens e monstros que existem',
    (r) => {
      expect(r.givers.length).toBeGreaterThan(0);
      expect(r.rumors.length).toBeGreaterThan(0);
      expect(r.hunts.length).toBeGreaterThan(0);
      expect(r.shop.length).toBeGreaterThan(0);
      for (const id of r.shop) expect(getItem(id), id).toBeDefined();
      const monsters = [
        ...r.road.map((m) => m.id),
        ...r.hunts.flatMap((h) => h.monsters),
        ...r.dungeons.flatMap((d) => [...d.monsters.map((m) => m.id), ...d.bosses]),
      ];
      for (const id of monsters) expect(getMonster(id), id).toBeDefined();
      for (const d of r.dungeons) expect(getTheme(d.theme), d.theme).toBeDefined();
    },
  );

  it.each(REGIONS)('$name: chefes e encontros servem para cada ND da faixa', (r) => {
    for (let nd = r.levels[0]; nd <= r.levels[1]; nd++) {
      for (const d of r.dungeons) {
        const boss = pickBoss(d, nd + BOSS_BUDGET);
        expect(boss.nd, `${d.theme} ND ${nd}`).toBeLessThanOrEqual(nd + BOSS_BUDGET);
        expect(boss.nd, `${d.theme} ND ${nd}`).toBeGreaterThanOrEqual(nd - 3);
        // Um encontro comum cheio tem algum monstro que cabe no orçamento.
        const budget = nd * COMBAT_BUDGET;
        expect(
          d.monsters.some((m) => getMonster(m.id)!.nd <= budget),
          `${d.theme} ND ${nd}`,
        ).toBe(true);
        const rng = new Rng(createRngState(nd));
        const enemies = buildEncounter(d.monsters, budget, rng, null);
        const total = enemies.reduce((s, e) => s + getMonster(e.monster)!.nd * (e.count ?? 1), 0);
        expect(total).toBeLessThanOrEqual(budget + 1e-9);
      }
    }
  });

  it('todo tema é usado em alguma região, e os modelos de missão têm texto', () => {
    const used = new Set(REGIONS.flatMap((r) => r.dungeons.map((d) => d.theme)));
    for (const theme of THEMES) expect(used).toContain(theme.id);
    for (const list of Object.values(QUEST_TEMPLATES)) expect(list.length).toBeGreaterThan(0);
  });

  it('masmorras das regiões passam no validador (cada tema, cada ND da faixa)', () => {
    const failures: string[] = [];
    let seed = 0;
    for (const r of REGIONS) {
      for (const d of r.dungeons) {
        for (let nd = r.levels[0]; nd <= r.levels[1]; nd++) {
          for (let k = 0; k < 10; k++) {
            const dungeon = generateDungeon({
              seed: seed++,
              nd,
              depth: 1,
              themeId: d.theme,
              pool: d,
              prefix: `m${seed}`,
              exit: { sceneId: cityId(r.id), label: 'Voltar' },
              quest: { id: 'q1', kind: 'recuperar', object: 'o anel' },
            });
            const problems = validateScenes(
              Object.values(dungeon.scenes),
              dungeon.startSceneId,
              worldOptions,
            );
            if (problems.length) failures.push(`${r.id}/${d.theme}/${nd}: ${problems.join('; ')}`);
          }
        }
      }
    }
    expect(seed).toBeGreaterThanOrEqual(600);
    expect(failures).toEqual([]);
  });
});

describe('cidade', () => {
  it('começa na praça de Pedralva, com 3 missões no quadro', () => {
    const state = startWorld();
    expect(state.sceneId).toBe(cityId(START_REGION));
    expect(state.world!.inCity).toBe(true);
    expect(state.world!.visited).toEqual([START_REGION]);
    expect(state.world!.offers).toHaveLength(3);
    const ids = availableActions(state).map((a) => a.id);
    expect(ids).toEqual(
      expect.arrayContaining(['portao', 'taverna', 'loja', 'templo', 'estradas']),
    );
  });

  it('as cenas de cidade de todas as regiões passam no validador', () => {
    let state = startWorld(3, testHero({ level: 20, hp: 300 }));
    state = { ...state, gold: 10_000 };
    for (const r of REGIONS) {
      const scenes = [undefined, ...CITY_PLACES].map(
        (place) => findScene(state, cityId(r.id, place)) as Scene,
      );
      expect(validateScenes(scenes, cityId(r.id), worldOptions)).toEqual([]);
    }
  });

  it('loja: comprar cobra o preço; vender paga metade; equipado não se vende', () => {
    let state = act(startWorld(), 'loja');
    state = { ...state, gold: 100 };
    const potions = () => state.character.inventory.find((i) => i.itemId === 'pocao-de-cura')!.qty;
    const before = potions();
    state = act(state, 'comprar:pocao-de-cura');
    expect(state.gold).toBe(80);
    expect(potions()).toBe(before + 1);
    state = act(state, 'vender:pocao-de-cura');
    expect(state.gold).toBe(90);
    const ids = availableActions(state).map((a) => a.id);
    expect(ids).not.toContain('vender:espada-longa');
    expect(ids).not.toContain('vender:camisao-de-cota');
    expect(ids).toContain('vender:pocao-de-cura');
  });

  it('templo: cura completa por 5 PO por nível', () => {
    let state = act(startWorld(), 'templo');
    state = { ...state, gold: 20, character: { ...state.character, hp: 3, mp: 0 } };
    state = act(state, 'cura');
    expect(state.gold).toBe(15);
    expect(state.character.hp).toBe(27);
    expect(state.character.mp).toBe(3);
  });

  it('taverna: aceita até 3 missões e conta boatos', () => {
    let state = act(startWorld(), 'taverna');
    for (let i = 0; i < MAX_QUESTS; i++) state = act(state, 'aceitar:');
    expect(state.world!.quests).toHaveLength(3);
    expect(availableActions(state).some((a) => a.id.startsWith('aceitar:'))).toBe(false);
    const rumor = step(state, { type: 'choose', choiceId: 'boatos' });
    expect(rumor.events[0]).toMatchObject({ type: 'narration' });
    state = act(state, 'desistir:');
    expect(state.world!.quests).toHaveLength(2);
  });
});

/** Procura uma seed cujo quadro inicial tenha uma missão do tipo pedido. */
function worldWithQuest(kind: string, hero: Character): GameState {
  for (let seed = 0; seed < 200; seed++) {
    const state = startWorld(seed, hero);
    if (state.world!.offers.some((q) => q.kind === kind)) return state;
  }
  throw new Error(`Nenhuma seed com missão "${kind}" no quadro.`);
}

/** Atravessa a masmorra atual pelo caminho mais curto até o chefe e o derrota. */
function clearBoss(state: GameState): GameState {
  const d = state.dungeon!;
  const bossIndex = d.rooms.findIndex((r) => r.kind === 'chefe');
  const path: number[] = [];
  for (let i: number | null = bossIndex; i !== null && i !== 0; i = d.rooms[i]!.parent) {
    path.unshift(i);
  }
  for (const index of path) {
    state = act(state, `ir-${index}`);
    for (let tries = 0; tries < 50 && state.sceneId !== d.rooms[index]!.sceneId; tries++) {
      state = settle(state);
      if (state.status !== 'playing') return state;
      if (state.sceneId === d.rooms[index]!.sceneId) break;
      const ids = availableActions(state)
        .filter((a) => !a.locked)
        .map((a) => a.id);
      const pick =
        ['lutar', 'enfrentar', 'avancar', 'atravessar', 'forcar', 'resolver'].find((id) =>
          ids.includes(id),
        ) ?? ids.find((id) => id !== 'voltar')!;
      state = act(state, pick);
    }
  }
  return settle(state);
}

/** Volta da sala do chefe até a cidade. */
function leave(state: GameState): GameState {
  state = act(state, 'sair');
  return act(state, 'cidade');
}

describe('missões: o ciclo cidade → missão → masmorra → cidade', () => {
  const strong = testHero({ level: 4, hp: 400, mp: 40 });

  it('limpar: aceitar, ir à masmorra da missão, vencer o chefe, voltar e receber', () => {
    let state = act(worldWithQuest('limpar', strong), 'taverna');
    const quest = state.world!.offers.find((q) => q.kind === 'limpar')!;
    state = act(state, `aceitar:${quest.id}`);
    state = act(act(state, 'voltar'), 'portao');
    state = act(state, `missao:${quest.id}`);
    expect(state.dungeon!.name).toBe(quest.dungeon!.name);
    expect(state.dungeon!.nd).toBe(quest.nd);
    expect(state.world!.inCity).toBe(false);

    state = clearBoss(state);
    expect(state.status).toBe('playing');
    expect(state.world!.quests.find((q) => q.id === quest.id)!.done).toBe(true);

    state = leave(state);
    expect(state.sceneId).toBe(cityId(START_REGION));
    expect(state.dungeon).toBeNull();
    expect(state.world!.inCity).toBe(true);
    expect(Object.keys(state.flags).some((f) => f.startsWith('m1.'))).toBe(false);

    const { gold, xp } = state;
    state = act(state, 'taverna');
    state = act(state, `entregar:${quest.id}`);
    expect(state.gold).toBe(gold + quest.reward.gold);
    expect(state.xp).toBe(xp + quest.reward.xp);
    expect(state.world!.quests).toHaveLength(0);
    expect(state.world!.questsDone).toBe(1);
  });

  it('recuperar: o objeto fica com o chefe e precisa ser procurado', () => {
    let state = act(worldWithQuest('recuperar', strong), 'taverna');
    const quest = state.world!.offers.find((q) => q.kind === 'recuperar')!;
    state = act(state, `aceitar:${quest.id}`);
    state = act(act(act(state, 'voltar'), 'portao'), `missao:${quest.id}`);
    state = clearBoss(state);
    expect(state.world!.quests[0]!.done).toBe(false);
    state = act(state, 'missao');
    expect(state.world!.quests[0]!.done).toBe(true);
  });

  it('caçar: cada vitória conta os bichos derrubados', () => {
    let state = act(worldWithQuest('cacar', strong), 'taverna');
    const quest = state.world!.offers.find((q) => q.kind === 'cacar')!;
    state = act(state, `aceitar:${quest.id}`);
    state = act(act(state, 'voltar'), 'portao');
    for (let i = 0; i < 20 && !state.world!.quests[0]!.done; i++) {
      state = settle(act(state, `cacar:${quest.id}`));
      expect(state.status).toBe('playing');
      expect(state.sceneId).toBe(cityId(START_REGION, 'portao'));
    }
    expect(state.world!.quests[0]!.done).toBe(true);
    expect(state.world!.quests[0]!.progress).toBe(quest.goal);
  });

  it('entregar: viajar até a cidade de destino cumpre a missão', () => {
    let state = act(worldWithQuest('entregar', strong), 'taverna');
    const quest = state.world!.offers.find((q) => q.kind === 'entregar')!;
    state = act(state, `aceitar:${quest.id}`);
    state = act(act(state, 'voltar'), 'estradas');
    state = act(state, `viajar:${quest.deliverTo}`);
    // Resolve o evento da estrada, se houver, até chegar.
    for (let i = 0; i < 20 && !isCityScene(state.sceneId); i++) {
      state = settle(state);
      if (isCityScene(state.sceneId)) break;
      const ids = availableActions(state)
        .filter((a) => !a.locked)
        .map((a) => a.id);
      state = act(
        state,
        ['lutar', 'seguir', 'contornar', 'revirar'].find((id) => ids.includes(id))!,
      );
    }
    expect(state.sceneId).toBe(cityId(quest.deliverTo!));
    expect(state.world!.regionId).toBe(quest.deliverTo);
    expect(state.world!.road).toBeNull();
    expect(state.world!.quests[0]!.done).toBe(true);
  });
});

describe('viagens', () => {
  it('eventos de estrada passam no validador e sempre chegam à cidade', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      let state = act(startWorld(seed, testHero({ level: 5, hp: 300 })), 'estradas');
      state = act(state, 'viajar:mata');
      const road = state.world!.road;
      if (road) {
        seen.add(Object.keys(road.scenes)[0]!);
        const scenes = Object.values(road.scenes);
        expect(validateScenes(scenes, scenes[0]!.id, worldOptions)).toEqual([]);
      } else {
        expect(state.sceneId).toBe(cityId('mata'));
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });

  it('chegar a uma região nova a marca como visitada e renova o quadro', () => {
    let state = act(startWorld(2, testHero({ level: 5, hp: 300 })), 'estradas');
    const offers = state.world!.offers.map((q) => q.id);
    state = act(state, 'viajar:mata');
    for (let i = 0; i < 20 && !isCityScene(state.sceneId); i++) {
      state = settle(state);
      const ids = availableActions(state)
        .filter((a) => !a.locked)
        .map((a) => a.id);
      if (isCityScene(state.sceneId)) break;
      state = act(
        state,
        ['lutar', 'seguir', 'contornar', 'revirar'].find((id) => ids.includes(id))!,
      );
    }
    expect(state.world!.visited).toEqual(['vale', 'mata']);
    expect(state.world!.offers.map((q) => q.id)).not.toEqual(offers);
    expect(state.world!.offers.every((q) => q.regionId === 'mata')).toBe(true);
    expect(state.world!.offers.every((q) => q.nd >= 5)).toBe(true);
  });
});

describe('expedições sem missão', () => {
  it('explorar gera uma masmorra da região com o ND do herói dentro da faixa', () => {
    let state = act(startWorld(4, testHero({ level: 7, hp: 300 })), 'portao');
    state = act(state, 'explorar');
    const region = getRegion(START_REGION)!;
    expect(state.dungeon!.nd).toBe(regionNd(region, 7));
    expect(state.dungeon!.nd).toBe(4);
    expect(state.dungeon!.returnTo).toBe(cityId(START_REGION));
    // Sair pela entrada volta à cidade, sem encerrar a jornada.
    state = act(act(state, 'sair'), 'cidade');
    expect(state.status).toBe('playing');
    expect(state.sceneId).toBe(cityId(START_REGION));
  });

  it('300 jornadas com escolhas aleatórias nunca ficam sem saída', () => {
    let expeditions = 0;
    for (let seed = 0; seed < 300; seed++) {
      const policy = new Rng(createRngState(`mundo-${seed}`));
      let state = startWorld(seed, testHero({ hp: 60 }));
      for (let turn = 0; turn < 200 && state.status === 'playing'; turn++) {
        const options = availableActions(state).filter(
          (c) => !c.locked && c.id !== 'aposentar' && !c.id.startsWith('viajar'),
        );
        expect(options.length, `sem ações em ${state.sceneId}`).toBeGreaterThan(0);
        state = step(state, policy.pick(options).action).state;
      }
      expeditions += state.world!.expeditions;
    }
    expect(expeditions).toBeGreaterThan(0);
  }, 30_000);
});

describe('save com mundo', () => {
  it('passa pelo JSON e pela checagem de conteúdo, na cidade e na masmorra', () => {
    let state = act(startWorld(6, testHero({ level: 3, hp: 200 })), 'taverna');
    state = act(state, 'aceitar:');
    for (const s of [state, act(act(act(state, 'voltar'), 'portao'), 'explorar')]) {
      const loaded = loadState(JSON.parse(JSON.stringify(s)));
      expect(checkContent(loaded)).toEqual([]);
      expect(availableActions(loaded).map((a) => a.id)).toEqual(
        availableActions(s).map((a) => a.id),
      );
    }
  });
});
