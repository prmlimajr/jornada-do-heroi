import type { AttributeId } from './attributes';

export const SKILLS = {
  acrobacia: { name: 'Acrobacia', attribute: 'des' },
  atletismo: { name: 'Atletismo', attribute: 'for' },
  conhecimento: { name: 'Conhecimento', attribute: 'int' },
  cura: { name: 'Cura', attribute: 'sab' },
  diplomacia: { name: 'Diplomacia', attribute: 'car' },
  enganacao: { name: 'Enganação', attribute: 'car' },
  fortitude: { name: 'Fortitude', attribute: 'con' },
  furtividade: { name: 'Furtividade', attribute: 'des' },
  iniciativa: { name: 'Iniciativa', attribute: 'des' },
  intimidacao: { name: 'Intimidação', attribute: 'car' },
  intuicao: { name: 'Intuição', attribute: 'sab' },
  ladinagem: { name: 'Ladinagem', attribute: 'des' },
  luta: { name: 'Luta', attribute: 'for' },
  misticismo: { name: 'Misticismo', attribute: 'int' },
  oficio: { name: 'Ofício', attribute: 'int' },
  percepcao: { name: 'Percepção', attribute: 'sab' },
  pontaria: { name: 'Pontaria', attribute: 'des' },
  reflexos: { name: 'Reflexos', attribute: 'des' },
  sobrevivencia: { name: 'Sobrevivência', attribute: 'sab' },
  vontade: { name: 'Vontade', attribute: 'sab' },
} as const satisfies Record<string, { name: string; attribute: AttributeId }>;

export type SkillId = keyof typeof SKILLS;

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Bônus fixo de perícia treinada. */
export const TRAINED_BONUS = 2;

export function isSkillId(value: string): value is SkillId {
  return Object.hasOwn(SKILLS, value);
}
