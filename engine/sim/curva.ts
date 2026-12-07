/**
 * Curva de dificuldade do mundo (fase 8): para cada nível, um herói de referência com o
 * equipamento típico da região (encantamento +0 no Vale até +3 nos Ermos) e 2 poções entra
 * numa masmorra da região (ND = nível − 1, dentro da faixa da região, como no jogo) e tenta vencer o chefe. Mostra vitória, morte e
 * retirada por classe e nível, para achar degraus na curva.
 *
 *   npm run sim:curva                      # níveis 1, 3, 5, ..., 19 e 20; 100 masmorras cada
 *   npm run sim:curva -- --niveis 5,6,7,8 --n 300
 *   npm run sim:curva -- --heroi ladino
 */
import { parseArgs } from 'node:util';
import {
  REGIONS,
  allActions,
  cityId,
  getItem,
  isCityScene,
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
    n: { type: 'string', default: '100' },
    niveis: { type: 'string', default: '1,3,5,7,9,11,13,15,17,19,20' },
    heroi: { type: 'string' },
    fuga: { type: 'string', default: '0.3' },
    recuo: { type: 'string', default: '0.35' },
  },
});
const RUNS = Number(values.n);
const LEVELS = values.niveis!.split(',').map(Number);

/** Equipamento por classe; o encantamento sobe com a região (índice 0 a 4 → +0 a +3). */
const KIT: Record<string, { melee: string; ranged?: string; armor?: string; shield?: string }> = {
  guerreiro: { melee: 'espada-longa', armor: 'brunea', shield: 'escudo-pesado' },
  ladino: { melee: 'espada-curta', ranged: 'arco-curto', armor: 'couro-batido' },
  arcanista: { melee: 'cajado-arcano', ranged: 'besta-leve' },
};
const TIER = [0, 1, 2, 2, 3];
const POTION = [
  'pocao-de-cura',
  'pocao-de-cura-maior',
  'pocao-de-cura-maior',
  'pocao-de-cura-superior',
  'pocao-de-cura-superior',
];

function equipped(hero: Character, regionIndex: number): Character {
  const tier = TIER[regionIndex]!;
  const kit = KIT[hero.classId]!;
  const id = (base: string) => (tier > 0 ? `${base}-${tier}` : base);
  const pick = (base: string | undefined) =>
    base && getItem(id(base)) ? id(base) : (base ?? null);
  // Armadura completa a partir da 3ª região para quem usa armadura pesada.
  const armorBase = kit.armor === 'brunea' && regionIndex >= 2 ? 'armadura-completa' : kit.armor;
  const equipment = {
    melee: pick(kit.melee),
    ranged: kit.ranged ? pick(kit.ranged) : hero.equipment.ranged,
    armor: armorBase ? pick(armorBase) : null,
    shield: kit.shield ? pick(kit.shield) : null,
  };
  const items = Object.values(equipment).filter((v): v is string => !!v);
  const potion = POTION[regionIndex]!;
  return {
    ...hero,
    equipment,
    inventory: [...items.map((itemId) => ({ itemId, qty: 1 })), { itemId: potion, qty: 2 }],
  };
}

type Outcome = 'victory' | 'dead' | 'retreat';

function runDungeon(hero: Character, regionIndex: number, seed: number): Outcome {
  const region = REGIONS[regionIndex]!;
  let state: GameState = newGame(hero, `curva-${seed}`, 'mundo').state;
  state = {
    ...state,
    sceneId: cityId(region.id, 'portao'),
    world: { ...state.world!, regionId: region.id, visited: [region.id], inCity: true },
  };
  state = step(state, { type: 'choose', choiceId: 'explorar' }).state;
  const boss = state.dungeon!.rooms.find((r) => r.kind === 'chefe')!;
  let won = false;
  for (let turn = 0; turn < 3000 && state.status === 'playing'; turn++) {
    if (state.combat) {
      state = step(state, simpleCombatPolicy(state, { fleeBelow: Number(values.fuga) })).state;
      continue;
    }
    if (state.pendingChoices.length > 0) {
      state = resolveLevelUps(state);
      continue;
    }
    if (state.dungeon && (state.flags[boss.clearFlag ?? ''] ?? 0) > 0) won = true;
    if (isCityScene(state.sceneId)) break;
    if (hurt(state, 0.5)) {
      const potion = allActions(state).find((a) => a.id.startsWith('item:use:pocao-de-cura'));
      if (potion) {
        state = step(state, potion.action).state;
        continue;
      }
    }
    const id = dungeonChoice(state, { wantDeeper: false, retreatBelow: Number(values.recuo) });
    state = step(state, { type: 'choose', choiceId: id }).state;
  }
  if (state.status === 'dead') {
    if (process.env.CAUSES)
      console.log(
        `    morte: ${state.stats.deathCause} em ${state.dungeon?.themeId} (ND ${state.dungeon?.nd})`,
      );
    return 'dead';
  }
  if (!won && process.env.CAUSES)
    console.log(`    recuo em ${state.dungeon?.themeId ?? '?'}: PV ${state.character.hp}`);
  return won ? 'victory' : 'retreat';
}

const pct = (n: number) => `${Math.round((100 * n) / RUNS)}%`.padStart(4);
console.log(`\n${RUNS} masmorras por linha · ND = nível · equipamento e poções da região\n`);
console.log(
  '  nível  região   ' +
    Object.keys(HEROES)
      .filter((h) => !values.heroi || h === values.heroi)
      .map((h) => h.padEnd(26))
      .join(''),
);
for (const level of LEVELS) {
  const regionIndex = REGIONS.findIndex((r) => level >= r.levels[0] && level <= r.levels[1]);
  const cells: string[] = [];
  for (const [name, draft] of Object.entries(HEROES)) {
    if (values.heroi && values.heroi !== name) continue;
    const hero = equipped(makeHero(name, draft, level), regionIndex);
    const counts: Record<Outcome, number> = { victory: 0, dead: 0, retreat: 0 };
    for (let seed = 0; seed < RUNS; seed++) counts[runDungeon(hero, regionIndex, seed)]++;
    cells.push(
      `V ${pct(counts.victory)} M ${pct(counts.dead)} R ${pct(counts.retreat)}`.padEnd(26),
    );
  }
  console.log(
    `  ${String(level).padStart(5)}  ${REGIONS[regionIndex]!.id.padEnd(8)} ${cells.join('')}`,
  );
}
console.log('\n  V = venceu o chefe, M = morreu, R = recuou sem vencer\n');
