import type { DungeonTheme } from '../../world/dungeon/types';
import { caverna } from './caverna';
import { covil } from './covil';
import { cripta } from './cripta';

/** Temas de masmorra. Tema novo: crie o arquivo e inclua aqui. */
export const THEMES: readonly DungeonTheme[] = [cripta, caverna, covil];

export function getTheme(id: string): DungeonTheme | undefined {
  return THEMES.find((t) => t.id === id);
}
