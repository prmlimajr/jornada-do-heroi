import type { Power } from '../../powers/types';
import { PODERES_ARCANISTA } from './arcanista';
import { PODERES_GERAIS } from './gerais';
import { PODERES_GUERREIRO } from './guerreiro';
import { PODERES_LADINO } from './ladino';
import { PODERES_CLERIGO } from './clerigo';
import { PODERES_RACAS } from './racas';

/** Todos os poderes. Poder novo: adicione no arquivo da classe (ou em gerais.ts). */
export const POWERS: readonly Power[] = [
  ...PODERES_GUERREIRO,
  ...PODERES_LADINO,
  ...PODERES_ARCANISTA,
  ...PODERES_CLERIGO,
  ...PODERES_GERAIS,
  ...PODERES_RACAS,
];

const byId = new Map(POWERS.map((p) => [p.id, p]));

export function getPower(id: string): Power | undefined {
  return byId.get(id);
}

export function requirePower(id: string): Power {
  const power = byId.get(id);
  if (!power) throw new Error(`Poder desconhecido: ${id}`);
  return power;
}
