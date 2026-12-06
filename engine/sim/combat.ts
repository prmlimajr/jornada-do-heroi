/**
 * Simulador de combate: roda N combates de cada herói de referência contra cada encontro
 * das aventuras e mostra taxa de vitória, rodadas e PV restantes.
 *
 *   npm run sim                         # todos os heróis × todos os encontros, 1000 vezes
 *   npm run sim -- --n 5000             # mais repetições
 *   npm run sim -- --heroi arcanista    # filtra heróis (guerreiro, ladino, arcanista)
 *   npm run sim -- --encontro ratos     # filtra encontros pelo nome
 *   npm run sim -- --nivel 3            # heróis de outro nível
 *   npm run sim -- --fuga 0.25          # herói foge abaixo de 25% dos PV
 *
 * No fim, simula a Cripta do Moinho inteira com os 3 combates seguidos (porão → ossuário →
 * câmara): sem descanso, descansando antes do chefe, e explorando tudo e equipando o que acha
 * (escudo do ninho, maça do ossuário). Nos combates, a política bebe poções com PV baixos.
 */
import { parseArgs } from 'node:util';
import {
  ADVENTURES,
  createCharacter,
  emptyDraft,
  maxHp,
  newGame,
  step,
  type Character,
  type CharacterDraft,
  type CombatSpec,
  type Outcome,
  type GameState,
  type Scene,
  availableActions,
  allActions,
  simpleCombatPolicy,
} from '../src/index';

const { values } = parseArgs({
  options: {
    n: { type: 'string', default: '1000' },
    heroi: { type: 'string' },
    encontro: { type: 'string' },
    nivel: { type: 'string', default: '1' },
    fuga: { type: 'string', default: '0' },
  },
});

const RUNS = Number(values.n);
const LEVEL = Number(values.nivel);
const FLEE_BELOW = Number(values.fuga);

/** Heróis de referência: distribuições típicas de cada classe. */
const HEROES: Record<string, Partial<CharacterDraft>> = {
  guerreiro: {
    raceId: 'humano',
    classId: 'guerreiro',
    raceAttributeChoices: ['for', 'con', 'des'],
    baseAttributes: { for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 },
    classSkillChoices: ['atletismo', 'percepcao'],
    extraSkillChoices: ['intimidacao'],
  },
  ladino: {
    raceId: 'elfo',
    classId: 'ladino',
    baseAttributes: { for: 0, des: 4, con: 1, int: 1, sab: 1, car: 0 },
    classSkillChoices: [
      'furtividade',
      'percepcao',
      'acrobacia',
      'atletismo',
      'luta',
      'intimidacao',
    ],
  },
  arcanista: {
    raceId: 'elfo',
    classId: 'arcanista',
    baseAttributes: { for: -1, des: 2, con: 1, int: 4, sab: 1, car: 0 },
    classSkillChoices: ['percepcao', 'diplomacia'],
  },
};

function makeHero(name: string, draft: Partial<CharacterDraft>): Character {
  const result = createCharacter({ ...emptyDraft(), name, ...draft });
  if (!result.ok) throw new Error(`${name}: ${JSON.stringify(result.errors)}`);
  const hero = { ...result.character, level: LEVEL };
  return { ...hero, hp: maxHp(hero) };
}

/** Todos os combates das aventuras, com um nome legível. */
function collectEncounters(): { name: string; spec: CombatSpec }[] {
  const found: { name: string; spec: CombatSpec }[] = [];
  const seen = new Set<string>();
  const visit = (outcome: Outcome | undefined, where: string) => {
    if (!outcome?.combat) return;
    const key = JSON.stringify(outcome.combat.enemies);
    if (!seen.has(key)) {
      seen.add(key);
      const enemies = outcome.combat.enemies
        .map((e) => `${e.count ?? 1}× ${e.monster}${e.distance === 'longe' ? ' (longe)' : ''}`)
        .join(' + ');
      found.push({ name: `${where}: ${enemies}`, spec: outcome.combat });
    }
    visit(outcome.combat.victory, where);
    visit(outcome.combat.fled, where);
  };
  for (const { scenes } of ADVENTURES) {
    for (const scene of scenes) {
      for (const choice of scene.choices) {
        visit(choice.success, scene.id);
        visit(choice.failure, scene.id);
      }
    }
  }
  return found;
}

interface Result {
  wins: number;
  deaths: number;
  fled: number;
  rounds: number;
  hpLeft: number;
}

function simulate(hero: Character, spec: CombatSpec): Result {
  const scenes: Scene[] = [
    {
      id: 'sim',
      text: '.',
      choices: [
        {
          id: 'lutar',
          label: '.',
          success: { combat: { ...spec, victory: { next: 'fim' }, fled: { next: 'fim' } } },
        },
      ],
    },
    { id: 'fim', text: '.', onEnter: [{ type: 'endAdventure', result: 'victory' }], choices: [] },
  ];
  const lookup = (id: string) => scenes.find((s) => s.id === id);
  const result: Result = { wins: 0, deaths: 0, fled: 0, rounds: 0, hpLeft: 0 };

  for (let seed = 0; seed < RUNS; seed++) {
    let { state } = newGame(hero, `sim-${seed}`, 'sim', lookup, 'sim');
    state = step(state, { type: 'choose', choiceId: 'lutar' }, lookup).state;
    let rounds = 1;
    while (state.combat) {
      rounds = state.combat.round;
      state = step(state, simpleCombatPolicy(state, { fleeBelow: FLEE_BELOW }), lookup).state;
    }
    result.rounds += rounds;
    if (state.status === 'dead') result.deaths++;
    else if (state.stats.combatsWon > 0) {
      result.wins++;
      result.hpLeft += state.character.hp / maxHp(state.character);
    } else result.fled++;
  }
  return result;
}

const pct = (n: number) => `${((100 * n) / RUNS).toFixed(1)}%`.padStart(6);

const heroes = Object.entries(HEROES).filter(([name]) => !values.heroi || name === values.heroi);
const encounters = collectEncounters().filter(
  (e) => !values.encontro || e.name.includes(values.encontro),
);

console.log(
  `\n${RUNS} combates por par · nível ${LEVEL} · fuga abaixo de ${FLEE_BELOW * 100}% PV\n`,
);
for (const encounter of encounters) {
  console.log(encounter.name);
  for (const [name, draft] of heroes) {
    const hero = makeHero(name, draft);
    const r = simulate(hero, encounter.spec);
    const hp = r.wins ? `${Math.round((100 * r.hpLeft) / r.wins)}%` : '—';
    console.log(
      `  ${name.padEnd(10)} ${String(hero.hp).padStart(3)} PV · vitória ${pct(r.wins)} · ` +
        `morte ${pct(r.deaths)} · fuga ${pct(r.fled)} · ${(r.rounds / RUNS).toFixed(1)} rodadas · ` +
        `PV ao vencer ${hp}`,
    );
  }
  console.log();
}

/** Caminhos da cripta com os 3 combates. Cada escolha é repetida enquanto estiver disponível. */
const PATHS: Record<string, string[]> = {
  'sem descanso': [
    'procurar-entrada',
    'porao',
    'lutar',
    'passagem',
    'ossuario',
    'amuleto',
    'voltar',
    'camara',
    'golpear',
  ],
  'descansando antes do chefe': [
    'procurar-entrada',
    'porao',
    'lutar',
    'passagem',
    'ossuario',
    'amuleto',
    'voltar',
    'sair',
    'acampar',
    'porao',
    'passagem',
    'folego',
    'camara',
    'golpear',
  ],
  'explorando e equipando o que acha': [
    'procurar-entrada',
    'porao',
    'lutar',
    'ninho',
    'equip:escudo-leve',
    'passagem',
    'nichos',
    'ossuario',
    'amuleto',
    'equip:maca',
    'voltar',
    'sair',
    'acampar',
    'porao',
    'passagem',
    'folego',
    'camara',
    'golpear',
  ],
};

function runDungeon(hero: Character, seed: number, path: string[]): GameState {
  let { state } = newGame(hero, `cripta-${seed}`);
  for (const choiceId of path) {
    if (choiceId.startsWith('equip:')) {
      // Equipa se a classe souber usar; senão segue em frente.
      const action = allActions(state).find((a) => a.id === `item:${choiceId}` && !a.locked);
      if (action) state = step(state, action.action).state;
      continue;
    }
    const scene = state.sceneId;
    for (let i = 0; i < 30 && state.status === 'playing'; i++) {
      const available = availableActions(state).some((a) => a.id === choiceId && !a.locked);
      if (state.sceneId !== scene || !available) break;
      state = step(state, { type: 'choose', choiceId }).state;
      while (state.combat) {
        state = step(state, simpleCombatPolicy(state, { fleeBelow: FLEE_BELOW })).state;
      }
    }
    if (state.status !== 'playing') break;
  }
  return state;
}

for (const [pathName, path] of Object.entries(PATHS)) {
  console.log(`Cripta do Moinho completa, 3 combates, ${pathName}`);
  for (const [name, draft] of heroes) {
    const hero = makeHero(name, draft);
    let finished = 0;
    let dead = 0;
    const causes = new Map<string, number>();
    for (let seed = 0; seed < RUNS; seed++) {
      const end = runDungeon(hero, seed, path);
      if (end.status === 'finished') finished++;
      if (end.status === 'dead') {
        dead++;
        const cause = end.stats.deathCause ?? '?';
        causes.set(cause, (causes.get(cause) ?? 0) + 1);
      }
    }
    const top = [...causes.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cause, n]) => `${cause} ${pct(n).trim()}`)
      .join(', ');
    console.log(
      `  ${name.padEnd(10)} vitória ${pct(finished)} · morte ${pct(dead)}${top ? ` (${top})` : ''}`,
    );
  }
  console.log();
}
