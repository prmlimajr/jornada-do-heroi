/** Política de exploração de masmorra: usada pelo idle e pelos simuladores. */
import { maxHp } from '../character/derive';
import { availableActions } from '../game/step';
import type { GameState } from '../game/state';
import { carryCapacity, usedSlots } from '../items/inventory';

/** Ids de escolha que valem a pena, em ordem de preferência, quando disponíveis. */
const GOODIES = [
  'missao',
  'pegar',
  'abrir',
  'destrancar',
  'arrombar',
  'vasculhar',
  'moedas',
  'dar-pocao',
  'tratar',
  'conversar',
];

/** Comprar mais uma poção? Só com espaço na mochila e menos de 4 poções. */
function wantsPotion(state: GameState): boolean {
  const hero = state.character;
  const potions = hero.inventory
    .filter((s) => s.itemId.startsWith('pocao-de-cura'))
    .reduce((sum, s) => sum + s.qty, 0);
  return potions < 4 && usedSlots(hero) < carryCapacity(hero);
}

export function hurt(state: GameState, below: number): boolean {
  return state.character.hp < maxHp(state.character) * below;
}

/** Caminho na árvore: índices da entrada até a sala. */
function pathTo(state: GameState, index: number): number[] {
  const rooms = state.dungeon!.rooms;
  const path: number[] = [];
  for (let i: number | null = index; i !== null; i = rooms[i]!.parent) path.unshift(i);
  return path;
}

/** Próxima sala para onde ir: a não visitada mais próxima; o chefe só depois de todas. */
function target(state: GameState): number {
  const rooms = state.dungeon!.rooms;
  const seen = (i: number) => (state.sceneVisits[rooms[i]!.sceneId] ?? 0) > 0;
  const here = rooms.findIndex((r) => r.sceneId === state.sceneId);
  const hereDepth = pathTo(state, here).length;
  const pending = rooms
    .map((r, i) => i)
    .filter((i) => !seen(i) && rooms[i]!.kind !== 'chefe')
    .filter((i) => rooms[i]!.parent !== null && seen(rooms[i]!.parent!));
  if (pending.length === 0) return rooms.findIndex((r) => r.kind === 'chefe');
  // Mais perto = maior prefixo comum com o caminho atual.
  const mine = pathTo(state, here);
  const score = (i: number) => {
    const p = pathTo(state, i);
    let common = 0;
    while (common < p.length && p[common] === mine[common]) common++;
    return hereDepth - common + (p.length - common);
  };
  return pending.sort((a, b) => score(a) - score(b))[0]!;
}

export interface DungeonPolicyOptions {
  /** Desce para a próxima masmorra depois do chefe (em vez de sair). */
  wantDeeper: boolean;
  /** Abaixo desta fração de PV e sem poção, volta e sai da masmorra. */
  retreatBelow: number;
}

/**
 * Explora todas as salas antes do chefe (a mais próxima primeiro), luta em toda guarda,
 * desarma armadilhas se for treinado em Ladinagem, abre baús, ajuda o ferido, reza,
 * descansa com PV baixos e compra poções. Ferido e sem poção, volta e sai.
 */
export function dungeonChoice(state: GameState, options: DungeonPolicyOptions): string {
  const ids = availableActions(state)
    .filter((a) => !a.locked)
    .map((a) => a.id);
  const has = (id: string) => ids.includes(id);
  const hero = state.character;
  const dungeon = state.dungeon!;
  const room = dungeon.rooms.findIndex((r) => r.sceneId === state.sceneId);
  if (has('cidade')) return 'cidade';

  const potion = hero.inventory.some((i) => i.itemId.startsWith('pocao-de-cura'));
  if (hurt(state, 0.6)) {
    for (const id of ['descansar', 'acampar', 'oferenda', 'rezar', 'beber']) if (has(id)) return id;
  }
  // Muito ferido e sem poção: volta para a entrada e sai.
  if (hurt(state, options.retreatBelow) && !potion) return room === 0 ? 'sair' : 'voltar';

  // Guardas.
  if (room === -1) {
    if (has('desarmar') && hero.trainedSkills.includes('ladinagem')) return 'desarmar';
    for (const id of ['lutar', 'enfrentar', 'avancar', 'atravessar', 'resolver', 'forcar']) {
      if (has(id)) return id;
    }
    return has('voltar') ? 'voltar' : ids[0]!;
  }
  const kind = dungeon.rooms[room]!.kind;
  if (kind === 'chefe' && (has('descer') || has('sair'))) {
    const goodie = GOODIES.find(has);
    if (goodie) return goodie;
    return options.wantDeeper && has('descer') ? 'descer' : 'sair';
  }
  if (has('comprar-pocao') && state.gold >= 40 && wantsPotion(state)) return 'comprar-pocao';
  const goodie = GOODIES.find(has);
  if (goodie) return goodie;

  const goal = target(state);
  const path = pathTo(state, goal);
  const next = path[path.indexOf(room) + 1];
  if (next !== undefined && path.includes(room)) {
    return has(`ir-${next}-livre`) ? `ir-${next}-livre` : `ir-${next}`;
  }
  return has('voltar') ? 'voltar' : ids[0]!;
}
