import type { GameState } from '../game/state';
import { itemCount } from '../items/inventory';
import type { Condition } from './types';

export function evaluate(condition: Condition, state: GameState): boolean {
  switch (condition.type) {
    case 'flag':
      return (state.flags[condition.flag] ?? 0) >= (condition.min ?? 1);
    case 'not':
      return !evaluate(condition.condition, state);
    case 'any':
      return condition.conditions.some((c) => evaluate(c, state));
    case 'class':
      return state.character.classId === condition.classId;
    case 'race':
      return state.character.raceId === condition.raceId;
    case 'trained':
      return state.character.trainedSkills.includes(condition.skill);
    case 'revisit':
      return (state.sceneVisits[state.sceneId] ?? 0) > 1;
    case 'hasItem':
      return itemCount(state.character, condition.itemId) >= (condition.qty ?? 1);
    case 'visited':
      return (state.sceneVisits[condition.sceneId] ?? 0) > 0;
    case 'gold':
      return state.gold >= condition.amount;
  }
}

export function evaluateAll(conditions: readonly Condition[] | undefined, state: GameState) {
  return (conditions ?? []).every((c) => evaluate(c, state));
}
