/** Heróis de referência e escolhas automáticas de nível, usados pelos simuladores. */
import {
  createCharacter,
  eligiblePowers,
  emptyDraft,
  getClass,
  maxHp,
  maxMp,
  step,
  type Character,
  type CharacterDraft,
  type GameState,
  type PlayerAction,
} from '../src/index';

/** Heróis de referência: distribuições típicas de cada classe. */
export const HEROES: Record<string, Partial<CharacterDraft>> = {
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

/** Ordem de preferência dos poderes de cada classe (o simulador escolhe o primeiro disponível). */
const POWER_PREFERENCE: Record<string, string[]> = {
  guerreiro: [
    'especializacao',
    'golpe-devastador',
    'segundo-folego',
    'pele-de-ferro',
    'vigor',
    'vigor-de-batalha',
    'especializacao-maior',
    'golpe-demolidor',
    'pele-de-aco',
    'folego-inesgotavel',
    'investida',
    'furia-do-veterano',
    'inabalavel',
    'vigor-maior',
    'defesa-instintiva',
    'golpe-firme',
  ],
  ladino: [
    'truque-sujo',
    'esquiva',
    'furtivo-aprimorado',
    'mira-afiada',
    'vigor',
    'precisao',
    'recuperacao-rapida',
    'golpe-baixo',
    'esquiva-sobrenatural',
    'resiliencia',
    'lamina-envenenada',
    'oportunista',
    'golpe-assassino',
    'vigor-maior',
    'defesa-instintiva',
    'golpe-firme',
  ],
  arcanista: [
    'armadura-arcana',
    'seta-infalivel',
    'explosao-arcana',
    'foco-arcano',
    'vigor',
    'escudo-mistico',
    'relampago',
    'regeneracao-mistica',
    'bola-de-fogo',
    'armadura-arcana-maior',
    'lanca-de-gelo',
    'foco-arcano-maior',
    'reserva-mistica',
    'reserva-mistica-maior',
    'raio-desintegrador',
    'chuva-de-meteoros',
    'vigor-maior',
    'defesa-instintiva',
  ],
};

export const preferred = (classId: string, options: string[]): string => {
  const order = POWER_PREFERENCE[classId] ?? [];
  return order.find((id) => options.includes(id)) ?? options[0]!;
};

/** Herói de nível 1 levado até `level`: poder preferido a cada nível, atributo-chave no 4. */
export function makeHero(name: string, draft: Partial<CharacterDraft>, level = 1): Character {
  const result = createCharacter({ ...emptyDraft(), name, ...draft });
  if (!result.ok) throw new Error(`${name}: ${JSON.stringify(result.errors)}`);
  const hero = result.character;
  const cls = getClass(hero.classId)!;
  while (hero.level < level) {
    hero.level += 1;
    if (hero.level % 4 === 0) hero.baseAttributes[cls.keyAttribute] += 1;
    const options = eligiblePowers(hero).map((p) => p.id);
    if (options.length) hero.powers.push(preferred(hero.classId, options));
  }
  return { ...hero, hp: maxHp(hero), mp: maxMp(hero) };
}

/** Resolve escolhas de nível pendentes (no meio da cripta) com a mesma preferência. */
export function resolveLevelUps(state: GameState): GameState {
  while (state.pendingChoices.length > 0 && state.status === 'playing') {
    const pending = state.pendingChoices[0]!;
    const action: PlayerAction =
      pending.kind === 'power'
        ? { type: 'choosePower', powerId: preferred(state.character.classId, pending.options) }
        : { type: 'raiseAttribute', attribute: getClass(state.character.classId)!.keyAttribute };
    state = step(state, action).state;
  }
  return state;
}
