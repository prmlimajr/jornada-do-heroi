/**
 * Simulador de masmorras procedurais: um herói de referência atravessa masmorras geradas
 * com uma política de exploração e mostra vitória, morte, retirada, nível e XP no fim.
 *
 *   npm run sim:masmorra                       # 300 jornadas por classe, 1 masmorra
 *   npm run sim:masmorra -- --n 1000
 *   npm run sim:masmorra -- --masmorras 3      # desce até a 3ª masmorra antes de sair
 *   npm run sim:masmorra -- --tema caverna     # só um tema (cripta, caverna, covil)
 *   npm run sim:masmorra -- --heroi arcanista
 *   npm run sim:masmorra -- --fuga 0          # nunca foge do combate (padrão: abaixo de 30% PV)
 *   npm run sim:masmorra -- --recuo 0.5       # sai da masmorra abaixo de 50% PV sem poção (padrão 35%)
 *
 * Política (sim/dungeonPolicy.ts): explora todas as salas antes do chefe, luta em toda guarda,
 * abre baús, descansa com PV baixos e bebe uma poção fora de combate abaixo de 50% PV.
 * Abaixo de 35% PV (--recuo) e sem poção, volta e sai da masmorra (retirada).
 */
import { parseArgs } from 'node:util';
import {
  allActions,
  availableActions,
  newGame,
  simpleCombatPolicy,
  step,
  type Character,
  type GameState,
} from '../src/index';
import { dungeonChoice, hurt } from './dungeonPolicy';
import { HEROES, makeHero, resolveLevelUps } from './heroes';

const { values } = parseArgs({
  options: {
    n: { type: 'string', default: '300' },
    masmorras: { type: 'string', default: '1' },
    tema: { type: 'string' },
    fuga: { type: 'string', default: '0.3' },
    recuo: { type: 'string', default: '0.35' },
    heroi: { type: 'string' },
  },
});
const RUNS = Number(values.n);
const DUNGEONS = Number(values.masmorras);
const FLEE_BELOW = Number(values.fuga);
const RETREAT_BELOW = Number(values.recuo);

function playRun(hero: Character, seed: number): GameState {
  let { state } = newGame(hero, `masmorra-${seed}`, 'masmorra');
  if (values.tema) {
    // Refaz até cair no tema pedido (o tema sai da seed).
    for (let k = 0; state.dungeon?.themeId !== values.tema && k < 50; k++) {
      state = newGame(hero, `masmorra-${seed}-${k}`, 'masmorra').state;
    }
  }
  for (let turn = 0; turn < 3000 && state.status === 'playing'; turn++) {
    if (state.combat) {
      state = step(state, simpleCombatPolicy(state, { fleeBelow: FLEE_BELOW })).state;
      continue;
    }
    if (state.pendingChoices.length > 0) {
      state = resolveLevelUps(state);
      continue;
    }
    if (hurt(state, 0.5)) {
      const potion = allActions(state).find((a) => a.id === 'item:use:pocao-de-cura');
      if (potion) {
        state = step(state, potion.action).state;
        continue;
      }
    }
    const id = dungeonChoice(state, {
      wantDeeper: (state.dungeon?.depth ?? 1) < DUNGEONS,
      retreatBelow: RETREAT_BELOW,
    });
    const view = availableActions(state).find((a) => a.id === id);
    if (!view) throw new Error(`Política escolheu "${id}" indisponível em ${state.sceneId}`);
    state = step(state, view.action).state;
  }
  return state;
}

const pct = (n: number) => `${((100 * n) / RUNS).toFixed(1)}%`.padStart(6);

console.log(
  `\n${RUNS} jornadas por classe · ${DUNGEONS} masmorra(s)` +
    `${values.tema ? ` · tema ${values.tema}` : ''} · herói começa no nível 1\n`,
);
for (const [name, draft] of Object.entries(HEROES)) {
  if (values.heroi && values.heroi !== name) continue;
  const hero = makeHero(name, draft);
  const totals = { victory: 0, retreat: 0, dead: 0, level: 0, xp: 0, depth: 0, gold: 0 };
  const causes = new Map<string, number>();
  const deathDepth = new Map<number, number>();
  for (let seed = 0; seed < RUNS; seed++) {
    const end = playRun(hero, seed);
    if (end.status === 'dead') {
      totals.dead++;
      const cause = end.stats.deathCause ?? '?';
      causes.set(cause, (causes.get(cause) ?? 0) + 1);
      const d = end.dungeon?.depth ?? 1;
      deathDepth.set(d, (deathDepth.get(d) ?? 0) + 1);
    } else if (end.result === 'victory') totals.victory++;
    else totals.retreat++;
    totals.level += end.character.level;
    totals.xp += end.xp;
    totals.gold += end.gold;
    totals.depth += end.dungeon?.depth ?? 1;
  }
  const top = [...causes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cause, n]) => `${cause} ${pct(n).trim()}`)
    .join(', ');
  const byDepth = [...deathDepth.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([d, n]) => `m${d}: ${pct(n).trim()}`)
    .join(', ');
  console.log(
    `  ${name.padEnd(10)} vitória ${pct(totals.victory)} · morte ${pct(totals.dead)} · ` +
      `retirada ${pct(totals.retreat)} · nível final ${(totals.level / RUNS).toFixed(1)} · ` +
      `XP ${Math.round(totals.xp / RUNS)} · ouro ${Math.round(totals.gold / RUNS)}`,
  );
  if (top)
    console.log(`             mortes: ${top}${DUNGEONS > 1 ? ` · por masmorra: ${byDepth}` : ''}`);
}
console.log();
