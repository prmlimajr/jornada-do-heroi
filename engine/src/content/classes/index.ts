import type { CharacterClass } from '../../character/types';
import { arcanista } from './arcanista';
import { guerreiro } from './guerreiro';
import { ladino } from './ladino';
import { clerigo } from './clerigo';

/** Todas as classes jogáveis, na ordem em que aparecem na criação. */
export const CLASSES: readonly CharacterClass[] = [guerreiro, ladino, arcanista, clerigo];

export function getClass(id: string): CharacterClass | undefined {
  return CLASSES.find((cls) => cls.id === id);
}
