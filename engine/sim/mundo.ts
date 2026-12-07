/**
 * Simulador da jornada pelo mundo: um herói de referência começa em Pedralva e o idle joga
 * sozinho (a mesma política do botão de auto-exploração, src/idle/), escolhendo os poderes e
 * viajando para a próxima região quando o nível permite. Mostra até onde cada classe chega:
 * nível, região, missões, mortes e em que nível morreu.
 *
 *   npm run sim:mundo                       # 100 jornadas por classe, até 8000 ações cada
 *   npm run sim:mundo -- --n 300 --acoes 20000
 *   npm run sim:mundo -- --heroi guerreiro
 *   npm run sim:mundo -- --estilo cautelosa  # cautelosa, equilibrada (padrão) ou agressiva
 *   npm run sim:mundo -- --seguro            # modo offline: nunca morre, para antes
 *   npm run sim:mundo -- --dificuldade dificil  # facil, normal (padrão), dificil ou lendario
 */
import { parseArgs } from 'node:util';
import {
  IDLE_PROFILES,
  REGIONS,
  defaultIdleSettings,
  isDifficulty,
  newGame,
  runIdle,
  type Character,
  type GameState,
  type Difficulty,
  type IdleStyle,
} from '../src/index';
import { HEROES, makeHero } from './heroes';

const { values } = parseArgs({
  options: {
    n: { type: 'string', default: '100' },
    acoes: { type: 'string', default: '8000' },
    estilo: { type: 'string', default: 'equilibrada' },
    seguro: { type: 'boolean', default: false },
    dificuldade: { type: 'string', default: 'normal' },
    heroi: { type: 'string' },
  },
});
const RUNS = Number(values.n);
const MAX_TURNS = Number(values.acoes);
if (!(values.estilo! in IDLE_PROFILES)) throw new Error(`Estilo desconhecido: ${values.estilo}`);
if (!isDifficulty(values.dificuldade))
  throw new Error(`Dificuldade desconhecida: ${values.dificuldade}`);
const SETTINGS = {
  ...defaultIdleSettings(),
  active: true,
  style: values.estilo as IdleStyle,
  autoLevelUp: true,
  travel: true,
};
const stops = new Map<string, number>();

function playRun(hero: Character, seed: number): GameState {
  const start = newGame(hero, `mundo-${seed}`, 'mundo', undefined, undefined, {
    difficulty: values.dificuldade as Difficulty,
  }).state;
  const run = runIdle(start, SETTINGS, { maxActions: MAX_TURNS, safe: values.seguro! });
  if (run.stop && run.stop.reason !== 'fim') {
    const key = `${run.stop.reason}@${run.state.sceneId.split('.').slice(0, 2).join('.')}`;
    stops.set(key, (stops.get(key) ?? 0) + 1);
  }
  return run.state;
}

console.log(
  `\n${RUNS} jornadas pelo mundo por classe · até ${MAX_TURNS} ações · herói começa no nível 1 · idle ${values.estilo}${values.seguro ? ' (seguro)' : ''} · ${values.dificuldade}\n`,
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
if (stops.size) {
  const list = [...stops.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  console.log(`  paradas do idle: ${list.map(([k, n]) => `${k} ${n}`).join(', ')}`);
}
console.log();
