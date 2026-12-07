import type { Monster } from '../../combat/types';
import { Rng, createRngState } from '../../core/rng';
import { THEMES, getTheme } from '../../content/dungeons';
import { getMonster } from '../../content/monsters';
import { DUNGEON_EVENTS } from '../../content/tables/events';
import { lootTableForNd } from '../../content/tables/loot';
import type {
  Choice,
  Effect,
  EncounterEnemy,
  Outcome,
  Scene,
  TextVariant,
} from '../../scenes/types';
import type { RoomContent, RoomContext } from './context';
import { ROOM_BUILDERS } from './rooms';
import { countMonster, joinList, withPreposition } from './text';
import type {
  DungeonQuest,
  DungeonRoom,
  DungeonState,
  DungeonTheme,
  MonsterPool,
  Place,
  RoomKind,
} from './types';

export const MIN_ROOMS = 6;
export const MAX_ROOMS = 15;
/** ND máximo das masmorras (o nível máximo do herói). */
export const MAX_DUNGEON_ND = 20;
const MAX_CHILDREN = 3;
const MAX_ENEMIES = 3;
/** Orçamento de ND de um encontro comum: ND da masmorra × isto × (½, ¾ ou 1). */
export const COMBAT_BUDGET = 0.6;
/** Orçamento do chefe: ND da masmorra + isto. */
export const BOSS_BUDGET = 0.25;

/** Peso de cada tipo nas salas que sobram depois das obrigatórias. */
const KIND_WEIGHTS: readonly [RoomKind, number][] = [
  ['combate', 28],
  ['corredor', 24],
  ['armadilha', 12],
  ['evento', 15],
  ['tesouro', 8],
  ['enigma', 10],
];
/** Toda masmorra tem pelo menos estas salas (além da entrada e do chefe). */
const REQUIRED_KINDS: readonly RoomKind[] = ['combate', 'combate', 'tesouro', 'evento'];

export interface DungeonOptions {
  seed: number;
  /** Profundidade (1 = primeira masmorra da expedição). */
  depth: number;
  nd: number;
  themeId?: string;
  /** Prefixo dos ids das cenas e flags. Padrão: "m<profundidade>". */
  prefix?: string;
  /** Nome fixo (o da missão). Padrão: sorteado do tema. */
  name?: string;
  /** Monstros e chefes (os da região). Padrão: os do tema. */
  pool?: MonsterPool;
  quest?: DungeonQuest;
  /** Saída para a cidade em vez de encerrar a jornada. */
  exit?: { sceneId: string; label: string };
}

export function weighted<T>(items: readonly T[], weight: (item: T) => number, rng: Rng): T {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let roll = rng.next() * total;
  for (const item of items) {
    roll -= weight(item);
    if (roll < 0) return item;
  }
  return items[items.length - 1]!;
}

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function requireMonster(id: string): Monster {
  const monster = getMonster(id);
  if (!monster) throw new Error(`Monstro desconhecido no tema: ${id}`);
  return monster;
}

/** Chefe: o de ND mais alto que caiba no orçamento (ou o mais fraco, se nenhum couber). */
export function pickBoss(pool: Pick<MonsterPool, 'bosses'>, budget: number): Monster {
  const bosses = pool.bosses.map(requireMonster).sort((a, b) => a.nd - b.nd);
  const fitting = bosses.filter((m) => m.nd <= budget);
  return fitting.at(-1) ?? bosses[0]!;
}

/**
 * Quantas salas (mínimo e máximo) para o ND: masmorras de ND alto são maiores.
 * ND 1–2: 6–9; ND 5–6: 8–11; ND 9–10: 10–13; ND 13 ou mais: 12–15.
 */
export function roomRange(nd: number): [number, number] {
  const min = Math.min(MAX_ROOMS - 3, MIN_ROOMS + Math.floor((nd - 1) / 2));
  return [min, Math.min(MAX_ROOMS, min + 3)];
}

/** Monta um encontro somando ND até o orçamento (até 3 inimigos). Atiradores começam longe. */
export function buildEncounter(
  monsters: MonsterPool['monsters'],
  budget: number,
  rng: Rng,
  boss: Monster | null,
): EncounterEnemy[] {
  const pool = monsters.map((m) => ({
    monster: requireMonster(m.id),
    weight: m.weight ?? 1,
  }));
  const picks: Monster[] = boss ? [boss] : [];
  let left = budget - (boss?.nd ?? 0);
  while (picks.length < MAX_ENEMIES) {
    const options = pool.filter((p) => p.monster.nd <= left + 1e-9);
    if (options.length === 0) break;
    const { monster } = weighted(options, (p) => p.weight, rng);
    picks.push(monster);
    left -= monster.nd;
  }
  if (picks.length === 0) {
    picks.push([...pool].sort((a, b) => a.monster.nd - b.monster.nd)[0]!.monster);
  }
  const groups: EncounterEnemy[] = [];
  for (const monster of picks) {
    const group = groups.find((g) => g.monster === monster.id);
    if (group) {
      group.count = (group.count ?? 1) + 1;
      continue;
    }
    const enemy: EncounterEnemy = { monster: monster.id, count: 1 };
    if (monster.attacks[0]?.kind === 'ranged') enemy.distance = 'longe';
    groups.push(enemy);
  }
  return groups;
}

export function describeEnemies(enemies: readonly EncounterEnemy[]): string {
  return joinList(enemies.map((e) => countMonster(requireMonster(e.monster), e.count ?? 1)));
}

/** Árvore de salas: cada sala nova se liga a uma das mais recentes que ainda tem espaço. */
function buildTree(count: number, rng: Rng): { parent: number | null; depth: number }[] {
  const nodes: { parent: number | null; depth: number; children: number }[] = [
    { parent: null, depth: 0, children: 0 },
  ];
  for (let i = 1; i < count; i++) {
    const open = nodes
      .map((n, index) => ({ n, index }))
      .filter(({ n, index }) => n.children < (index === 0 ? 2 : MAX_CHILDREN));
    const { n, index } = rng.pick(open.slice(-3));
    n.children += 1;
    nodes.push({ parent: index, depth: n.depth + 1, children: 0 });
  }
  return nodes;
}

function assignKinds(count: number, bossIndex: number, rng: Rng): RoomKind[] {
  const bag: RoomKind[] = [...REQUIRED_KINDS];
  while (bag.length < count - 2) bag.push(weighted(KIND_WEIGHTS, ([, w]) => w, rng)[0]);
  const order = shuffled(bag, rng);
  return Array.from({ length: count }, (_, i) =>
    i === 0 ? 'entrada' : i === bossIndex ? 'chefe' : order.pop()!,
  );
}

/** O tema serve para o ND (algum chefe dele cabe no encontro final)? */
export function themeFits(theme: DungeonTheme, nd: number): boolean {
  return theme.bosses.some((id) => requireMonster(id).nd <= nd + BOSS_BUDGET);
}

/** Gera uma masmorra completa (salas e cenas) a partir da seed. Mesma seed, mesma masmorra. */
export function generateDungeon(options: DungeonOptions): DungeonState {
  const rng = new Rng(createRngState(options.seed));
  const nd = Math.max(1, Math.min(MAX_DUNGEON_ND, options.nd));
  const fitting = THEMES.filter((t) => themeFits(t, nd));
  const theme = options.themeId
    ? getTheme(options.themeId)
    : rng.pick(fitting.length > 0 ? fitting : THEMES);
  if (!theme) throw new Error(`Tema de masmorra desconhecido: ${options.themeId}`);
  const pool: MonsterPool = options.pool ?? theme;
  const prefix = options.prefix ?? `m${options.depth}`;

  const count = rng.int(...roomRange(nd));
  const tree = buildTree(count, rng);
  const deepest = Math.max(...tree.map((t) => t.depth));
  const bossIndex = tree.map((t) => t.depth).lastIndexOf(deepest);
  const kinds = assignKinds(count, bossIndex, rng);

  const places = shuffled(theme.rooms, rng);
  const passages = shuffled(theme.passages, rng);
  const roomPlaces: Place[] = kinds.map((kind) =>
    kind === 'entrada'
      ? rng.pick(theme.entrance)
      : kind === 'chefe'
        ? rng.pick(theme.boss)
        : places.pop()!,
  );
  const texts = roomPlaces.map((p) => p.text);
  const rooms: DungeonRoom[] = tree.map((t, i) => {
    const kind = kinds[i]!;
    const place = roomPlaces[i]!;
    return {
      sceneId: `${prefix}.s${i}`,
      gateId: null,
      clearFlag: null,
      name: place.name,
      kind,
      parent: t.parent,
      passage: passages[(i - 1 + passages.length) % passages.length]!,
      children: [],
    };
  });
  rooms.forEach((r, i) => {
    if (r.parent !== null) rooms[r.parent]!.children.push(i);
  });

  const boss = pickBoss(pool, nd + BOSS_BUDGET);
  const lootTable = lootTableForNd(nd)?.id ?? 'nd-baixo';
  const exitId = `${prefix}.saida`;
  const bossRoom = rooms[bossIndex]!;
  const bossClear = `${bossRoom.sceneId}.livre`;

  // 1) Conteúdo de cada sala (pode criar uma cena de guarda).
  const contents: RoomContent[] = rooms.map((room) => {
    const parentSceneId = room.parent === null ? room.sceneId : rooms[room.parent]!.sceneId;
    const clearFlag = `${room.sceneId}.livre`;
    const ctx: RoomContext = {
      rng,
      theme,
      nd,
      room,
      parentSceneId,
      boss,
      flag: (name) => `${room.sceneId}.${name}`,
      dc: (extra = 0) => 12 + nd + extra,
      combatBudget: nd * COMBAT_BUDGET,
      bossBudget: nd + BOSS_BUDGET,
      hazard: () => `${nd}d6`,
      lootTable,
      xp: 10 * nd,
      pass: (text, effects = []): Outcome => {
        const outcome: Outcome = {
          effects: [{ type: 'setFlag', flag: clearFlag }, ...effects],
          next: room.sceneId,
        };
        if (text) outcome.text = text;
        return outcome;
      },
      encounter: (budget, opts) =>
        buildEncounter(pool.monsters, budget, rng, opts?.boss ? boss : null),
      describe: describeEnemies,
    };
    const content = buildContent(room.kind, ctx, exitId, options.quest, prefix);
    if (content.gate) {
      room.gateId = `${room.sceneId}.guarda`;
      room.clearFlag = clearFlag;
    }
    return content;
  });

  // 2) Cenas: sala (descrição + conteúdo + saídas) e guarda.
  const scenes: Record<string, Scene> = {};
  rooms.forEach((room, i) => {
    const content = contents[i]!;
    const parent = room.parent === null ? null : rooms[room.parent]!;
    const description = [texts[i], content.text].filter(Boolean).join(' ');
    const firstText =
      room.kind === 'entrada' ? `${rng.pick(theme.arrival)} ${description}` : description;
    const text: TextVariant[] = [
      ...(content.variants ?? []).map((v) => ({ ...v, text: `${texts[i]} ${v.text}` })),
      {
        when: [{ type: 'revisit' }],
        text: `Você está de volta ${withPreposition('a', room.name)}.`,
      },
      { text: firstText },
    ];
    const exits: Choice[] = room.children.flatMap((c) => exitChoices(rooms[c]!, c));
    const back: Choice[] = parent
      ? [
          {
            id: 'voltar',
            label: `Voltar ${withPreposition('a', parent.name)}`,
            success: { next: parent.sceneId },
          },
        ]
      : [];
    scenes[room.sceneId] = {
      id: room.sceneId,
      tags: ['masmorra', room.kind],
      text,
      choices: [...content.choices, ...exits, ...back],
    };
    if (content.gate && room.gateId) {
      scenes[room.gateId] = {
        id: room.gateId,
        tags: ['masmorra', 'guarda'],
        text: content.gate.text,
        choices: [
          ...content.gate.choices,
          {
            id: 'voltar',
            label: `Voltar ${withPreposition('a', parent?.name ?? room.name)}`,
            success: { next: parent?.sceneId ?? room.sceneId },
          },
        ],
      };
    }
  });

  const victory: Effect = { type: 'endAdventure', result: 'victory' };
  const retreat: Effect = { type: 'endAdventure', result: 'retreat' };
  const exitText: TextVariant[] = [
    {
      when: [{ type: 'flag', flag: bossClear }],
      text: `${theme.leave} O chefe deste lugar não vai mais incomodar ninguém.`,
    },
    { text: `${theme.leave} O que ficou lá embaixo, fica para outro dia.` },
  ];
  // No mundo, a saída leva de volta à cidade; na aventura de masmorras, encerra a jornada.
  scenes[exitId] = options.exit
    ? {
        id: exitId,
        tags: ['masmorra', 'saida'],
        text: exitText,
        choices: [
          {
            id: 'cidade',
            label: options.exit.label,
            success: { next: options.exit.sceneId },
          },
        ],
      }
    : {
        id: exitId,
        tags: ['masmorra', 'saida'],
        text: exitText,
        onEnter: [
          {
            type: 'if',
            when: [{ type: 'flag', flag: bossClear }],
            then: [victory],
            else: [retreat],
          },
        ],
        choices: [],
      };

  const pickedName = `${rng.pick(theme.names.start)} ${rng.pick(theme.names.end)}`;
  const name = options.name ?? pickedName;
  const dungeon: DungeonState = {
    id: prefix,
    name,
    themeId: theme.id,
    nd,
    depth: options.depth,
    seed: options.seed,
    startSceneId: rooms[0]!.sceneId,
    rooms,
    scenes,
  };
  if (options.exit) dungeon.returnTo = options.exit.sceneId;
  if (options.quest) dungeon.quest = options.quest;
  return dungeon;
}

/** Nome sorteado para uma masmorra do tema (para anunciar uma missão antes de gerá-la). */
export function dungeonName(theme: DungeonTheme, rng: Rng): string {
  return `${rng.pick(theme.names.start)} ${rng.pick(theme.names.end)}`;
}

/** Flag que marca o objeto da missão como encontrado nesta masmorra. */
export const questFlag = (prefix: string) => `${prefix}.missao`;

/** Saídas para uma sala filha: direto, ou pela guarda enquanto ela não for liberada. */
function exitChoices(child: DungeonRoom, index: number): Choice[] {
  const label: TextVariant[] = [
    {
      when: [{ type: 'visited', sceneId: child.sceneId }],
      text: `Ir ${withPreposition('a', child.name)}`,
    },
    { text: `Seguir ${child.passage}` },
  ];
  if (!child.gateId || !child.clearFlag) {
    return [{ id: `ir-${index}`, label, success: { next: child.sceneId } }];
  }
  const clear = { type: 'flag' as const, flag: child.clearFlag };
  return [
    {
      id: `ir-${index}`,
      label,
      requires: [{ type: 'not', condition: clear }],
      success: { next: child.gateId },
    },
    { id: `ir-${index}-livre`, label, requires: [clear], success: { next: child.sceneId } },
  ];
}

function buildContent(
  kind: RoomKind,
  ctx: RoomContext,
  exitId: string,
  quest: DungeonQuest | undefined,
  prefix: string,
): RoomContent {
  if (kind === 'entrada') {
    return {
      choices: [
        {
          id: 'descansar',
          label: 'Acampar na entrada antes de seguir',
          once: true,
          success: {
            text:
              'Você acende um fogo pequeno ainda perto da saída e dorme de verdade, pela ' +
              'última vez antes de descer. Acorda inteiro.',
            effects: [
              { type: 'heal', dice: 'full' },
              { type: 'restoreMp', dice: 'full' },
            ],
          },
        },
        { id: 'sair', label: 'Sair da masmorra', success: { next: exitId } },
      ],
    };
  }
  if (kind === 'evento') {
    return weighted(DUNGEON_EVENTS, (e) => e.weight, ctx.rng).build(ctx);
  }
  const builder = ROOM_BUILDERS[kind];
  if (!builder) throw new Error(`Tipo de sala sem modelo: ${kind}`);
  const content = builder(ctx);
  if (kind !== 'chefe') return content;
  const questChoices: Choice[] =
    quest?.kind === 'recuperar' && quest.object
      ? [
          {
            id: 'missao',
            label: `Procurar ${quest.object}`,
            once: true,
            success: {
              text: `Revirando o que o chefe guardava, você encontra ${quest.object}. Era isto que vieram buscar.`,
              effects: [{ type: 'setFlag', flag: questFlag(prefix) }],
            },
          },
        ]
      : [];
  return {
    ...content,
    choices: [
      ...questChoices,
      ...content.choices,
      {
        id: 'descer',
        label: 'Descer mais fundo',
        success: {
          text: 'Atrás do lugar do chefe, uma passagem desce ainda mais. Você respira fundo e desce.',
          dungeon: {},
        },
      },
      { id: 'sair', label: 'Voltar à superfície', success: { next: exitId } },
    ],
  };
}
