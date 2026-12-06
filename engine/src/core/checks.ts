import { skillBonus, type CharacterBuild } from '../character/derive';
import type { SkillId } from '../character/skills';
import { d20 } from './dice';
import type { Rng } from './rng';

export interface SkillCheckResult {
  skill: SkillId;
  natural: number;
  bonus: number;
  total: number;
  /** null quando o teste é livre, sem CD. */
  dc: number | null;
  success: boolean | null;
}

/** Teste de perícia: d20 + bônus ≥ CD. */
export function skillCheck(
  character: CharacterBuild,
  skill: SkillId,
  rng: Rng,
  dc: number | null = null,
): SkillCheckResult {
  const natural = d20(rng);
  const bonus = skillBonus(character, skill);
  const total = natural + bonus;
  return { skill, natural, bonus, total, dc, success: dc === null ? null : total >= dc };
}
