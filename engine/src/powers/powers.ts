import type { Character } from '../character/types';
import { getClass } from '../content/classes';
import { getRace } from '../content/races';
import { requirePower } from '../content/powers';
import type { Power, PowerEffect } from './types';

/** O mínimo do personagem para saber os poderes dele. */
export type PowerHolder = Pick<Character, 'classId' | 'level' | 'powers'> & { raceId?: string };

/** Poderes da raça + da classe já liberados pelo nível + escolhidos, sem repetição. */
export function heroPowerIds(c: PowerHolder): string[] {
  const fromRace = (c.raceId ? (getRace(c.raceId)?.traits ?? []) : [])
    .flatMap((t) => t.effects)
    .flatMap((e) => (e.type === 'power' ? [e.powerId] : []));
  const fromClass = (getClass(c.classId)?.features ?? [])
    .filter((f) => f.level <= c.level)
    .map((f) => f.powerId);
  return [...new Set([...fromRace, ...fromClass, ...c.powers])];
}

export function heroPowers(c: PowerHolder): Power[] {
  return heroPowerIds(c).map(requirePower);
}

export function hasPower(c: PowerHolder, powerId: string): boolean {
  return heroPowerIds(c).includes(powerId);
}

/** Todos os efeitos passivos de um tipo, de todos os poderes do herói. */
export function powerEffects<T extends PowerEffect['type']>(
  c: PowerHolder,
  type: T,
): Extract<PowerEffect, { type: T }>[] {
  return heroPowers(c)
    .flatMap((p) => p.effects ?? [])
    .filter((e): e is Extract<PowerEffect, { type: T }> => e.type === type);
}

/** Soma dos `amount` dos efeitos de um tipo que passam no filtro. */
export function sumEffects<
  T extends
    'defense' | 'skill' | 'attack' | 'damage' | 'spellAttack' | 'spellDamage' | 'defendBonus',
>(
  c: PowerHolder,
  type: T,
  filter: (e: Extract<PowerEffect, { type: T }>) => boolean = () => true,
): number {
  return powerEffects(c, type)
    .filter(filter)
    .reduce((sum, e) => sum + (e as { amount: number }).amount, 0);
}
