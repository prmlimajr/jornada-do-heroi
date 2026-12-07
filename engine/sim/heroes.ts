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
  levelUpAction,
  preferred,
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
  clerigo: {
    raceId: 'anao',
    classId: 'clerigo',
    baseAttributes: { for: 2, des: 1, con: 2, int: 0, sab: 3, car: 1 },
    classSkillChoices: ['luta', 'percepcao'],
  },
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
  for (let action = levelUpAction(state); action && state.status === 'playing';) {
    state = step(state, action).state;
    action = levelUpAction(state);
  }
  return state;
}
