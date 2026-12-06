import type { Monster } from '../../combat/types';
import { monstersNd0to2 } from './nd0-2';

/** Todos os monstros. Novo arquivo de faixa de ND: importe e inclua aqui. */
export const MONSTERS: readonly Monster[] = [...monstersNd0to2];

export function getMonster(id: string): Monster | undefined {
  return MONSTERS.find((m) => m.id === id);
}
