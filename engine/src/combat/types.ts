import type { AttributeId } from '../character/attributes';
import type { SkillId } from '../character/skills';

export const DAMAGE_TYPES = [
  'corte',
  'perfuracao',
  'impacto',
  'fogo',
  'frio',
  'eletricidade',
  'acido',
  'trevas',
  /** Energia mágica pura: quase nada resiste. */
  'essencia',
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

export const DAMAGE_TYPE_NAMES: Record<DamageType, string> = {
  corte: 'corte',
  perfuracao: 'perfuração',
  impacto: 'impacto',
  fogo: 'fogo',
  frio: 'frio',
  eletricidade: 'eletricidade',
  acido: 'ácido',
  trevas: 'trevas',
  essencia: 'essência',
};

/** Distância de um inimigo até o herói. */
export type Distance = 'perto' | 'longe';

/** Artigo usado nos textos: "o rato", "a caveira", "Aldo". */
export type Article = 'o' | 'a' | '';

export interface Weapon {
  id: string;
  name: string;
  /** Artigo da arma: "a espada longa", "o bordão", "os punhos". */
  article: 'o' | 'a' | 'os';
  kind: 'melee' | 'ranged';
  /** Dados de dano, sem modificador de atributo. */
  damage: string;
  damageType: DamageType;
  /** Atributo do teste de ataque (Força, ou Destreza para armas leves e à distância). */
  attackAttribute: AttributeId;
  /** Atributo somado ao dano (Força em armas corpo a corpo e de arremesso). */
  damageAttribute: AttributeId | null;
  /** Natural a partir do qual o acerto é crítico. */
  critRange: number;
  critMultiplier: number;
  /** Arma mágica (+1 a +3): soma no ataque e no dano. */
  magic?: number;
  /** Foco arcano (cajado): o bônus mágico também vale para o ataque e o dano das magias. */
  focus?: boolean;
}

export interface MonsterAttack {
  /** Com artigo: "uma mordida", "a espada enferrujada". */
  name: string;
  kind: 'melee' | 'ranged';
  bonus: number;
  /** Dados de dano já com bônus, ex.: "1d6+2". */
  damage: string;
  damageType: DamageType;
}

export interface Monster {
  id: string;
  name: string;
  /** Plural do nome, para textos como "dois goblins arqueiros". Padrão: nome + "s". */
  plural?: string;
  article: Article;
  description: string;
  /** Nível de desafio (0.25 = ¼). */
  nd: number;
  hp: number;
  defense: number;
  initiative: number;
  attacks: MonsterAttack[];
  /** Redução de dano por tipo. */
  resistances?: Partial<Record<DamageType, number>>;
  /** Sofre +50% de dano destes tipos. */
  weaknesses?: DamageType[];
  /** Perícia e CD para examinar a criatura. */
  knowledge: { skill: SkillId; dc: number };
  xp: number;
  /** Tesouro ao ser derrotado: rola na tabela do ND. Padrão: "padrao". Animais: "nenhum". */
  treasure?: 'nenhum' | 'padrao' | 'dobro';
}

/** Inimigo em combate (instância de um Monster). */
export interface Combatant {
  id: string;
  monsterId: string;
  name: string;
  article: Article;
  hp: number;
  maxHp: number;
  distance: Distance;
  /** Já agiu neste combate (inimigos que ainda não agiram estão desprevenidos). */
  hasActed: boolean;
  /** Perde o próximo turno (Truque Sujo). */
  stunned?: boolean;
}
