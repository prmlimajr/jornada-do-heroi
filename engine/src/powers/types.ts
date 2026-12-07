import type { AttributeId } from '../character/attributes';
import type { SkillId } from '../character/skills';
import type { Proficiency } from '../items/types';

/**
 * Efeitos passivos de um poder. Somam-se entre si (dois poderes com `defense: 2` dão +4).
 * Tipo novo: inclua aqui e trate onde o número é calculado (derive.ts, attack.ts, combat.ts).
 */
export type PowerEffect =
  /** PV extra por nível (conta todos os níveis, inclusive os passados). */
  | { type: 'maxHp'; perLevel: number }
  | { type: 'maxMp'; perLevel: number }
  | { type: 'defense'; amount: number }
  | { type: 'skill'; skill: SkillId; amount: number }
  /** Bônus no teste de ataque com armas (de um tipo, ou de todas). */
  | { type: 'attack'; amount: number; weapon?: 'melee' | 'ranged' }
  | { type: 'damage'; amount: number; weapon?: 'melee' | 'ranged' }
  /** Bônus no teste de ataque das magias. */
  | { type: 'spellAttack'; amount: number }
  /** Bônus no dano de cada magia (por alvo). */
  | { type: 'spellDamage'; amount: number }
  /** Ataque Furtivo: cada efeito soma 1d6 ao dano furtivo. */
  | { type: 'sneakAttack' }
  /** Conhece uma magia (content/spells). */
  | { type: 'spell'; spellId: string }
  /** Bônus extra ao usar "Defender-se". */
  | { type: 'defendBonus'; amount: number }
  /** "Recuar" passa a ser ação livre. */
  | { type: 'freeRetreat' }
  | { type: 'proficiency'; proficiency: Proficiency };

/** Ação ativa de um poder, usada no combate. */
export type PowerAction =
  /**
   * Técnica de arma: um ataque com bônus, pagando PM. Aparece como opção de ataque.
   * `stun`: se acertar, o alvo perde o próximo turno.
   */
  | {
      kind: 'technique';
      cost: number;
      weapon: 'melee' | 'ranged' | 'any';
      attackBonus?: number;
      extraDice?: string;
      stun?: boolean;
    }
  /** Cura a si mesmo: dados + `perLevel` × nível. Gasta o turno. */
  | { kind: 'heal'; cost: number; dice: string; perLevel?: number }
  /** Proteção até o fim do combate: +`defense` na Defesa. Gasta o turno. */
  | { kind: 'ward'; cost: number; defense: number };

export interface PowerRequirements {
  /** Nível mínimo do herói. */
  level?: number;
  powers?: string[];
  attribute?: { id: AttributeId; min: number };
}

export interface Power {
  id: string;
  name: string;
  description: string;
  /** Classe que pode escolher o poder, ou "geral" (qualquer classe). */
  source: string;
  requires?: PowerRequirements;
  effects?: PowerEffect[];
  action?: PowerAction;
  /** Verbo e texto da ação no combate: "Usar Segundo Fôlego". Padrão: o nome. */
  actionLabel?: string;
}
