import type { Race } from '../../character/types';
import { anao } from './anao';
import { elfo } from './elfo';
import { humano } from './humano';
import { meioOrc } from './meio-orc';
import { pequenino } from './pequenino';

/** Todas as raças jogáveis, na ordem em que aparecem na criação. */
export const RACES: readonly Race[] = [humano, anao, elfo, meioOrc, pequenino];

export function getRace(id: string): Race | undefined {
  return RACES.find((race) => race.id === id);
}
