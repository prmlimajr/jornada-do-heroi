import { describe, expect, it } from 'vitest';
import { Rng, createRngState } from '../../core/rng';
import { THEMES } from '../../content/dungeons';
import { getMonster } from '../../content/monsters';
import type { GameState } from '../../game/state';
import { availableActions, newGame, step } from '../../game/step';
import { testHero } from '../../game/testing';
import { checkContent, loadState } from '../../save/migrate';
import { validateScenes } from '../../scenes/validate';
import {
  MAX_DUNGEON_ND,
  MAX_ROOMS,
  MIN_ROOMS,
  generateDungeon,
  pickBoss,
  roomRange,
} from './generate';
import { dungeonMap } from './map';
import { countMonster, withPreposition } from './text';

const dungeon = (seed: number, nd = 1, depth = 1) => generateDungeon({ seed, nd, depth });

const startDungeonGame = (seed = 1, hero = testHero()) => newGame(hero, seed, 'masmorra').state;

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

describe('gerador de masmorras', () => {
  it('o validador aprova 1000 seeds (todos os temas e NDs de 1 a 20)', () => {
    const failures: string[] = [];
    for (let seed = 0; seed < 1000; seed++) {
      const d = generateDungeon({ seed, nd: (seed % 20) + 1, depth: (seed % 3) + 1 });
      const problems = validateScenes(Object.values(d.scenes), d.startSceneId);
      if (problems.length) failures.push(`seed ${seed}: ${problems.join('; ')}`);
    }
    expect(failures).toEqual([]);
  });

  it('tem de 6 a 15 salas, com combate, tesouro, evento e chefe na sala mais funda', () => {
    const sizes = new Set<number>();
    for (let seed = 0; seed < 300; seed++) {
      const nd = (seed % 20) + 1;
      const d = dungeon(seed, nd);
      sizes.add(d.rooms.length);
      const [min, max] = roomRange(nd);
      expect(d.rooms.length).toBeGreaterThanOrEqual(min);
      expect(d.rooms.length).toBeLessThanOrEqual(max);
      const kinds = d.rooms.map((r) => r.kind);
      expect(kinds.filter((k) => k === 'combate').length).toBeGreaterThanOrEqual(2);
      for (const k of ['entrada', 'tesouro', 'evento'] as const) expect(kinds).toContain(k);
      expect(kinds.filter((k) => k === 'chefe')).toHaveLength(1);
      const depthOf = (i: number): number => {
        const parent = d.rooms[i]!.parent;
        return parent === null ? 0 : depthOf(parent) + 1;
      };
      const bossIndex = kinds.indexOf('chefe');
      const deepest = Math.max(...d.rooms.map((_, i) => depthOf(i)));
      expect(depthOf(bossIndex)).toBe(deepest);
      expect(new Set(d.rooms.map((r) => r.name)).size).toBe(d.rooms.length);
    }
    expect(Math.min(...sizes)).toBe(MIN_ROOMS);
    expect(Math.max(...sizes)).toBe(MAX_ROOMS);
    expect(sizes.size).toBe(MAX_ROOMS - MIN_ROOMS + 1);
  });

  it('mesma seed gera a mesma masmorra; seeds diferentes, masmorras diferentes', () => {
    expect(dungeon(42)).toEqual(dungeon(42));
    const signatures = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const d = dungeon(seed);
      signatures.add(
        `${d.name}|${d.rooms.map((r) => `${r.kind}:${r.name}:${r.parent}`).join(',')}`,
      );
    }
    expect(signatures.size).toBe(200);
  });

  it('os encontros crescem com o ND e o chefe cabe no orçamento', () => {
    const cripta = THEMES.find((t) => t.id === 'cripta')!;
    expect(pickBoss(cripta, 1.25).id).toBe('zumbi');
    expect(pickBoss(cripta, 2).id).toBe('carnical');
    expect(pickBoss(cripta, 3).id).toBe('cavaleiro-sepulcral');
    expect(pickBoss(cripta, 6).id).toBe('necromante');
    const totalNd = (nd: number) => {
      let sum = 0;
      for (let seed = 0; seed < 50; seed++) {
        for (const scene of Object.values(dungeon(seed, nd).scenes)) {
          for (const c of scene.choices) {
            for (const e of c.success.combat?.enemies ?? []) {
              sum += getMonster(e.monster)!.nd * (e.count ?? 1);
            }
          }
        }
      }
      return sum;
    };
    expect(totalNd(4)).toBeGreaterThan(totalNd(1) * 2);
  });
});

describe('temas', () => {
  it.each(THEMES.map((t) => [t.id, t] as const))('%s tem peças suficientes', (_, theme) => {
    expect(theme.rooms.length).toBeGreaterThanOrEqual(MAX_ROOMS - 1);
    expect(new Set(theme.rooms.map((r) => r.name)).size).toBe(theme.rooms.length);
    for (const list of [theme.entrance, theme.boss, theme.passages, theme.arrival]) {
      expect(list.length).toBeGreaterThan(0);
    }
    for (const id of [...theme.monsters.map((m) => m.id), ...theme.bosses]) {
      expect(getMonster(id), id).toBeDefined();
    }
    for (const place of [...theme.rooms, ...theme.entrance, ...theme.boss]) {
      expect(place.name).toMatch(/^(o|a|os|as) /);
    }
  });
});

describe('texto', () => {
  it('contrai preposições e conta monstros', () => {
    expect(withPreposition('a', 'o vestíbulo')).toBe('ao vestíbulo');
    expect(withPreposition('a', 'a galeria')).toBe('à galeria');
    expect(withPreposition('de', 'as celas')).toBe('das celas');
    expect(countMonster(getMonster('aranha-gigante')!, 2)).toBe('duas aranhas gigantes');
    expect(countMonster(getMonster('cao-de-guarda')!, 2)).toBe('dois cães de guarda');
    expect(countMonster(getMonster('esqueleto')!, 1)).toBe('um esqueleto');
  });
});

describe('jogando uma masmorra', () => {
  it('começa na entrada, com o nome da masmorra no log', () => {
    const { state, events } = newGame(testHero(), 7, 'masmorra');
    expect(state.dungeon?.depth).toBe(1);
    expect(state.dungeon?.nd).toBe(1);
    expect(state.sceneId).toBe(state.dungeon?.startSceneId);
    expect(events[0]).toMatchObject({ type: 'dungeon', name: state.dungeon?.name });
    expect(availableActions(state).map((a) => a.id)).toContain('sair');
  });

  it('sair antes do chefe é retirada', () => {
    const state = act(startDungeonGame(), 'sair');
    expect(state.status).toBe('finished');
    expect(state.result).toBe('retreat');
  });

  it('o rótulo da saída muda depois de visitar a sala', () => {
    // Procura uma masmorra cuja entrada leva direto a uma sala sem guarda.
    for (let seed = 0; seed < 100; seed++) {
      let state = startDungeonGame(seed);
      const d = state.dungeon!;
      const child = d.rooms[0]!.children.find((c) => d.rooms[c]!.gateId === null);
      if (child === undefined) continue;
      const label = () => availableActions(state).find((a) => a.id === `ir-${child}`)!.label;
      expect(label()).toBe(`Seguir ${d.rooms[child]!.passage}`);
      state = act(state, `ir-${child}`);
      expect(dungeonMap(state)!.children.find((n) => n.current)?.name).not.toBeNull();
      state = act(state, 'voltar');
      expect(label()).toMatch(/^Ir (ao|à|aos|às) /);
      return;
    }
    throw new Error('Nenhuma seed com sala sem guarda ao lado da entrada.');
  });

  it('o mapa mostra só o que foi visitado', () => {
    const state = startDungeonGame(5);
    const map = dungeonMap(state)!;
    expect(map.current).toBe(true);
    expect(map.name).not.toBeNull();
    expect(map.children.length).toBeGreaterThan(0);
    for (const child of map.children) {
      expect(child.name).toBeNull();
      expect(child.children).toEqual([]);
    }
  });

  it('sobrevive a 300 partidas com escolhas aleatórias, e às vezes desce mais fundo', () => {
    const endings = { finished: 0, dead: 0, playing: 0 };
    let deeper = 0;
    for (let seed = 0; seed < 300; seed++) {
      const policy = new Rng(createRngState(`masmorra-${seed}`));
      let state = startDungeonGame(seed, testHero({ hp: 27 }));
      for (let turn = 0; turn < 250 && state.status === 'playing'; turn++) {
        const options = availableActions(state).filter((c) => !c.locked);
        expect(options.length, `sem ações em ${state.sceneId}`).toBeGreaterThan(0);
        state = step(state, policy.pick(options).action).state;
      }
      endings[state.status]++;
      if ((state.dungeon?.depth ?? 1) > 1) deeper++;
    }
    expect(endings.finished + endings.dead).toBeGreaterThan(0);
    expect(deeper).toBeGreaterThan(0);
  });
});

/** Herói forte o bastante para atravessar a masmorra pelo caminho mais curto até o chefe. */
function reachBoss(seed: number): GameState {
  let state = startDungeonGame(seed, testHero({ level: 5, hp: 500, mp: 50 }));
  const d = state.dungeon!;
  const bossIndex = d.rooms.findIndex((r) => r.kind === 'chefe');
  const path: number[] = [];
  for (let i: number | null = bossIndex; i !== null && i !== 0; i = d.rooms[i]!.parent)
    path.unshift(i);
  for (const index of path) {
    state = act(state, `ir-${index}`);
    // Resolve a guarda: luta, desarma, decifra ou força até passar.
    for (let tries = 0; tries < 200 && state.sceneId !== d.rooms[index]!.sceneId; tries++) {
      if (state.status !== 'playing') return state;
      if (state.pendingChoices.length > 0 || state.combat) {
        const first =
          availableActions(state).find(
            (a) => a.id.startsWith('attack') || a.id.startsWith('levelup'),
          ) ?? availableActions(state)[0]!;
        state = step(state, first.action).state;
        continue;
      }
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
  while (state.pendingChoices.length > 0)
    state = step(state, availableActions(state)[0]!.action).state;
  return state;
}

describe('fim da masmorra', () => {
  it('vencer o chefe libera a saída com vitória', () => {
    const state = reachBoss(11);
    expect(state.status).toBe('playing');
    expect(state.dungeon!.rooms.find((r) => r.sceneId === state.sceneId)?.kind).toBe('chefe');
    const out = act(state, 'sair');
    expect(out.result).toBe('victory');
  });

  it('descer mais fundo gera outra masmorra, mais difícil, e limpa as flags da anterior', () => {
    const state = reachBoss(12);
    const before = state.dungeon!;
    expect(Object.keys(state.flags).some((f) => f.startsWith(`${before.id}.`))).toBe(true);
    const down = act(state, 'descer');
    expect(down.dungeon!.depth).toBe(2);
    expect(down.dungeon!.id).toBe('m2');
    expect(down.dungeon!.nd).toBe(
      Math.min(MAX_DUNGEON_ND, before.nd + 1, down.character.level + 1),
    );
    expect(down.sceneId).toBe(down.dungeon!.startSceneId);
    expect(Object.keys(down.flags).some((f) => f.startsWith(`${before.id}.`))).toBe(false);
  });
});

describe('save com masmorra', () => {
  it('passa pelo JSON e pela checagem de conteúdo', () => {
    const state = startDungeonGame(9);
    const loaded = loadState(JSON.parse(JSON.stringify(state)));
    expect(loaded.dungeon?.name).toBe(state.dungeon?.name);
    expect(checkContent(loaded)).toEqual([]);
    expect(availableActions(loaded).length).toBeGreaterThan(0);
  });

  it('acusa masmorra salva com monstro que não existe mais', () => {
    const state = startDungeonGame(9);
    const broken = JSON.parse(
      JSON.stringify(state).replaceAll('"monster":"', '"monster":"sumido-'),
    ) as GameState;
    expect(checkContent(broken).some((p) => p.includes('sumido-'))).toBe(true);
  });
});
