/**
 * Simulador da jornada pelo mundo (fase 8): um herói de referência começa em Pedralva e segue
 * o ciclo cidade → missão → masmorra → cidade, mudando de região quando o nível permite.
 * Mostra até onde cada classe chega: nível, região, missões, mortes e em que nível morreu.
 *
 *   npm run sim:mundo                    # 100 jornadas por classe, até 8000 ações cada
 *   npm run sim:mundo -- --n 300 --acoes 20000
 *   npm run sim:mundo -- --heroi guerreiro
 *   npm run sim:mundo -- --fuga 0.3       # foge do combate abaixo de 30% PV (padrão)
 *
 * Política: cura no templo quando ferido, entrega e aceita missões (menos entregas para longe),
 * vende o que não usa, compra poções e equipamento melhor, faz caçadas e masmorras de missão
 * (ou explora) e viaja para a próxima região ao atingir o nível mínimo dela. Nas masmorras usa
 * a mesma política do sim:masmorra (sim/dungeonPolicy.ts), sem descer mais fundo.
 */
import { parseArgs } from 'node:util';
import {
  REGIONS,
  allActions,
  availableActions,
  cannotEquip,
  getItem,
  getRegion,
  maxHp,
  maxMp,
  newGame,
  simpleCombatPolicy,
  step,
  templeCost,
  type Character,
  type GameState,
} from '../src/index';
import { dungeonChoice, hurt } from './dungeonPolicy';
import { HEROES, makeHero, resolveLevelUps } from './heroes';

const { values } = parseArgs({
  options: {
    n: { type: 'string', default: '100' },
    acoes: { type: 'string', default: '8000' },
    fuga: { type: 'string', default: '0.3' },
    recuo: { type: 'string', default: '0.35' },
    heroi: { type: 'string' },
  },
});
const RUNS = Number(values.n);
const MAX_TURNS = Number(values.acoes);
const FLEE_BELOW = Number(values.fuga);
const RETREAT_BELOW = Number(values.recuo);

/** Peças que cada classe compra, na ordem de preferência por espaço de equipamento. */
const GEAR: Record<string, Record<string, string[]>> = {
  guerreiro: {
    melee: ['espada-longa'],
    armor: ['armadura-completa', 'meia-armadura', 'brunea'],
    shield: ['escudo-pesado'],
  },
  ladino: { melee: ['espada-curta'], ranged: ['arco-curto'], armor: ['couro-batido'] },
  arcanista: { melee: ['cajado-arcano'] },
};
const POTIONS = ['pocao-de-cura-superior', 'pocao-de-cura-maior', 'pocao-de-cura'];
const POTION_TARGET = 3;

/** Valor de uma peça (para decidir se vale trocar): bônus mágico pesa mais que a base. */
function gearValue(itemId: string | null): number {
  if (!itemId) return -1;
  const item = getItem(itemId)!;
  const magic = 'magic' in item ? (item.magic ?? 0) : 0;
  const defense = 'defense' in item ? item.defense : 0;
  return magic * 10 + defense * 3 + (item.category === 'arma' ? 1 : 0);
}

/** A classe não sabe usar o item? (comprar só o que dá para equipar) */
function missingFor(hero: Character, itemId: string): boolean {
  const probe = { ...hero, inventory: [...hero.inventory, { itemId, qty: 1 }] };
  const reason = cannotEquip(probe, itemId);
  return reason !== null && reason.startsWith('Você não sabe');
}

const ids = (state: GameState) =>
  availableActions(state)
    .filter((a) => !a.locked)
    .map((a) => a.id);

const place = (state: GameState) => state.sceneId.split('.')[2] ?? 'praca';

function potionCount(state: GameState): number {
  return state.character.inventory
    .filter((s) => s.itemId.startsWith('pocao-de-cura'))
    .reduce((sum, s) => sum + s.qty, 0);
}

/** O que comprar agora: uma peça melhor (deixando ouro para a cura) ou uma poção. */
function shoppingId(state: GameState): string | null {
  const available = ids(state);
  const hero = state.character;
  const reserve = templeCost(hero.level) * 2;
  const wants = GEAR[hero.classId] ?? {};
  let best: { id: string; gain: number } | null = null;
  for (const [slot, bases] of Object.entries(wants)) {
    const current = gearValue(hero.equipment[slot as keyof typeof hero.equipment]);
    for (const id of available) {
      if (!id.startsWith('comprar:')) continue;
      const itemId = id.slice('comprar:'.length);
      const base = bases.find((b) => itemId === b || itemId.startsWith(`${b}-`));
      if (!base) continue;
      const item = getItem(itemId)!;
      if (state.gold - item.price < reserve) continue;
      if (missingFor(hero, itemId)) continue;
      const gain = gearValue(itemId) - current;
      if (gain > 0 && (!best || gain > best.gain)) best = { id, gain };
    }
  }
  if (best) return best.id;
  if (potionCount(state) < POTION_TARGET) {
    for (const potion of POTIONS) {
      const id = `comprar:${potion}`;
      const price = getItem(potion)!.price;
      if (available.includes(id) && state.gold - price >= reserve / 2) return id;
    }
  }
  return null;
}

/** Vender: tesouros, materiais e equipamento que não está em uso. */
function sellingId(state: GameState): string | null {
  return (
    ids(state).find((id) => {
      if (!id.startsWith('vender:')) return false;
      const item = getItem(id.slice('vender:'.length))!;
      return item.category !== 'consumivel';
    }) ?? null
  );
}

interface Memory {
  /** Já passou pela taverna e pela loja desde a última chegada à cidade. */
  tavern: boolean;
  shop: boolean;
  lastScene: string;
}

function cityChoice(state: GameState, memory: Memory): string {
  const available = ids(state);
  const has = (id: string) => available.includes(id);
  const world = state.world!;
  const region = getRegion(world.regionId)!;
  const hero = state.character;
  const next = REGIONS[REGIONS.indexOf(region) + 1];
  const wounded = hero.hp < maxHp(hero) * 0.9 || hero.mp < maxMp(hero) * 0.5;
  // Nível para a próxima região: termina as missões daqui e parte.
  const leaving = !!next && hero.level >= next.levels[0];

  switch (place(state)) {
    case 'praca': {
      if (wounded && state.gold >= templeCost(hero.level)) return 'templo';
      const tired = hero.hp < maxHp(hero) / 2 || hero.mp < maxMp(hero) / 2;
      if (!memory.tavern || tired || world.quests.some((q) => q.done)) return 'taverna';
      if (!memory.shop) return 'loja';
      const pendingHere = world.quests.some(
        (q) => !q.done && !q.deliverTo && q.regionId === region.id,
      );
      if (leaving && !pendingHere) return 'estradas';
      return 'portao';
    }
    case 'templo':
      return has('cura') && wounded ? 'cura' : 'voltar';
    case 'taverna': {
      memory.tavern = true;
      const claim = available.find((id) => id.startsWith('entregar:'));
      if (claim) return claim;
      if (has('palheiro')) return 'palheiro';
      const accept = world.offers.find((q) => {
        if (!has(`aceitar:${q.id}`)) return false;
        if (leaving && !q.deliverTo) return false;
        // Entregas só para a próxima região, e só com nível para ela.
        if (q.deliverTo) return next?.id === q.deliverTo && hero.level >= next.levels[0] - 1;
        return true;
      });
      if (accept) return `aceitar:${accept.id}`;
      // Missões de outra região que ficaram para trás: desiste.
      const stale = world.quests.find(
        (q) => !q.done && !q.deliverTo && (q.regionId !== region.id || leaving),
      );
      if (stale) return `desistir:${stale.id}`;
      return 'voltar';
    }
    case 'loja': {
      memory.shop = true;
      return sellingId(state) ?? shoppingId(state) ?? 'voltar';
    }
    case 'portao': {
      const hunt = available.find((id) => id.startsWith('cacar:'));
      if (hunt) return hunt;
      const quest = available.find((id) => id.startsWith('missao:'));
      return quest ?? 'explorar';
    }
    case 'estradas':
      return next && has(`viajar:${next.id}`) ? `viajar:${next.id}` : 'voltar';
    default:
      return 'voltar';
  }
}

function roadChoice(state: GameState): string {
  const available = ids(state);
  return (
    ['lutar', 'comprar', 'revirar', 'ajudar', 'contornar', 'seguir'].find(
      (id) => available.includes(id) && !(id === 'comprar' && potionCount(state) >= POTION_TARGET),
    ) ??
    available.find((id) => id === 'seguir') ??
    available[0]!
  );
}

/** Equipa o que foi comprado (o simulador não equipa sozinho pela loja). */
function equipBest(state: GameState): GameState {
  for (const action of allActions(state)) {
    if (!action.id.startsWith('item:equip:') || action.locked) continue;
    const itemId = action.id.slice('item:equip:'.length);
    const item = getItem(itemId)!;
    const slot =
      item.category === 'arma'
        ? item.kind
        : item.category === 'armadura'
          ? 'armor'
          : item.category === 'escudo'
            ? 'shield'
            : null;
    if (!slot) continue;
    const wants = GEAR[state.character.classId]?.[slot] ?? [];
    if (!wants.some((b) => itemId === b || itemId.startsWith(`${b}-`))) continue;
    if (gearValue(itemId) > gearValue(state.character.equipment[slot])) {
      return step(state, action.action).state;
    }
  }
  return state;
}

function playRun(hero: Character, seed: number): GameState {
  let state = newGame(hero, `mundo-${seed}`, 'mundo').state;
  const memory: Memory = { tavern: false, shop: false, lastScene: '' };
  for (let turn = 0; turn < MAX_TURNS && state.status === 'playing'; turn++) {
    if (state.combat) {
      state = step(state, simpleCombatPolicy(state, { fleeBelow: FLEE_BELOW })).state;
      continue;
    }
    if (state.pendingChoices.length > 0) {
      state = resolveLevelUps(state);
      continue;
    }
    if (state.character.level >= 20 && state.world!.regionId === 'ermos' && turn > 0) {
      // Chegou ao topo: termina quando voltar à cidade.
      if (state.sceneId === 'cidade.ermos') break;
    }
    const equipped = equipBest(state);
    if (equipped !== state) {
      state = equipped;
      continue;
    }
    if (hurt(state, 0.5) && !state.sceneId.startsWith('cidade.')) {
      const potion = allActions(state).find((a) => a.id.startsWith('item:use:pocao-de-cura'));
      if (potion) {
        state = step(state, potion.action).state;
        continue;
      }
    }
    let id: string;
    if (state.sceneId.startsWith('cidade.')) {
      if (!memory.lastScene.startsWith('cidade.')) {
        memory.tavern = false;
        memory.shop = false;
      }
      id = cityChoice(state, memory);
    } else if (state.dungeon) {
      id = dungeonChoice(state, { wantDeeper: false, retreatBelow: RETREAT_BELOW });
    } else {
      id = roadChoice(state);
    }
    memory.lastScene = state.sceneId;
    const view = availableActions(state).find((a) => a.id === id);
    if (!view) throw new Error(`Política escolheu "${id}" indisponível em ${state.sceneId}`);
    const result = step(state, view.action);
    if (process.env.TRACE) {
      for (const e of result.events) {
        if (
          e.type === 'xp' ||
          e.type === 'levelUp' ||
          e.type === 'region' ||
          e.type === 'quest' ||
          e.type === 'dungeon'
        )
          console.log(turn, state.character.level, state.sceneId, JSON.stringify(e));
      }
    }
    state = result.state;
  }
  return state;
}

console.log(
  `\n${RUNS} jornadas pelo mundo por classe · até ${MAX_TURNS} ações · herói começa no nível 1\n`,
);
const pct = (n: number) => `${((100 * n) / RUNS).toFixed(0)}%`;
for (const [name, draft] of Object.entries(HEROES)) {
  if (values.heroi && values.heroi !== name) continue;
  const hero = makeHero(name, draft);
  let dead = 0;
  const totals = { level: 0, quests: 0, expeditions: 0, gold: 0, turns: 0 };
  const deathLevels = new Map<number, number>();
  const regions = new Map<string, number>();
  const levels: number[] = [];
  const causes = new Map<string, number>();
  for (let seed = 0; seed < RUNS; seed++) {
    const end = playRun(hero, seed);
    const level = end.character.level;
    levels.push(level);
    totals.level += level;
    totals.quests += end.world!.questsDone;
    totals.expeditions += end.world!.expeditions;
    totals.gold += end.gold;
    totals.turns += end.turn;
    const region = end.world!.regionId;
    regions.set(region, (regions.get(region) ?? 0) + 1);
    if (end.status === 'dead') {
      dead++;
      deathLevels.set(level, (deathLevels.get(level) ?? 0) + 1);
      const cause = end.stats.deathCause ?? '?';
      causes.set(cause, (causes.get(cause) ?? 0) + 1);
    }
  }
  levels.sort((a, b) => a - b);
  const median = levels[Math.floor(levels.length / 2)]!;
  console.log(
    `  ${name.padEnd(10)} morte ${pct(dead).padStart(4)} · nível médio ${(totals.level / RUNS).toFixed(1)} ` +
      `(mediana ${median}, máx ${levels.at(-1)}) · missões ${(totals.quests / RUNS).toFixed(1)} · ` +
      `expedições ${(totals.expeditions / RUNS).toFixed(1)} · ações ${Math.round(totals.turns / RUNS)}`,
  );
  const where = REGIONS.map((r) => `${r.id} ${pct(regions.get(r.id) ?? 0)}`).join(', ');
  console.log(`             região final: ${where}`);
  const byLevel = [...deathLevels.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([l, n]) => `${l}: ${n}`)
    .join(', ');
  const top = [...causes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([c, n]) => `${c} ${n}`)
    .join(', ');
  if (dead) console.log(`             mortes por nível: ${byLevel} · causas: ${top}`);
}
console.log();
