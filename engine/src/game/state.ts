import type { AttributeId } from '../character/attributes';
import type { Character } from '../character/types';
import type { RngState } from '../core/rng';
import type { Combatant, DamageType } from '../combat/types';
import type { CombatSpec } from '../scenes/types';
import type { EquipmentSlot } from '../items/types';
import type { DungeonState } from '../world/dungeon/types';
import type { WorldState } from '../world/types';
import type { IdleSettings } from '../idle/types';
import type { Difficulty } from '../meta/difficulty';

/** Versão do formato do GameState. Mudou o formato? Incremente e escreva uma migração (fase 4). */
export const SAVE_VERSION = 7;

export type GameStatus = 'playing' | 'dead' | 'finished';

/** Estado completo de uma jornada. JSON puro: salvar é serializar isto. */
export interface GameState {
  version: number;
  character: Character;
  rng: RngState;
  adventureId: string;
  sceneId: string;
  /** Quantas vezes cada cena foi visitada. */
  sceneVisits: Record<string, number>;
  /** Marcadores da história. Ausente = 0. */
  flags: Record<string, number>;
  /** Escolhas `once` já usadas, como "cena/escolha". */
  usedChoices: string[];
  xp: number;
  gold: number;
  status: GameStatus;
  result: 'victory' | 'retreat' | null;
  /** Número de ações tomadas. */
  turn: number;
  /** Combate em andamento, ou null. Durante o combate só valem ações de combate. */
  combat: CombatState | null;
  /** O que o herói sabe de cada monstro: "fraco:impacto", "resiste:corte". */
  bestiary: Record<string, string[]>;
  stats: RunStats;
  /** Escolhas de subida de nível ainda não feitas; a primeira é a da vez. */
  pendingChoices: PendingChoice[];
  /** Masmorra procedural atual, com as cenas geradas, ou null fora de uma. */
  dungeon: DungeonState | null;
  /** Mapa-múndi (região, missões, viagem), ou null nas aventuras sem mundo. */
  world: WorldState | null;
  /** Ajustes da auto-exploração (e se ela estava ligada, para o progresso offline). */
  idle: IdleSettings;
  /** Dificuldade escolhida na criação (fase 10). */
  difficulty: Difficulty;
}

export type PendingChoice =
  { kind: 'power'; level: number; options: string[] } | { kind: 'attribute'; level: number };

export interface CombatState {
  enemies: Combatant[];
  /** Ordem de iniciativa: "hero" e ids dos inimigos. */
  order: string[];
  round: number;
  /** "Defender-se" ativo até o próximo turno do herói. */
  heroDefending: boolean;
  /** Bônus de Defesa até o fim do combate (Armadura Arcana). */
  heroWard: number;
  /** Inimigos já examinados (exame é livre, uma vez por inimigo). */
  examined: string[];
  /** Elemento atual das magias do herói. */
  spellElement: DamageType;
  spec: CombatSpec;
}

export interface RunStats {
  enemiesDefeated: number;
  combatsWon: number;
  deathCause: string | null;
  /** Chefes vencidos (combates marcados `boss`). Conta para o legado. */
  bossesDefeated: number;
  /** Vezes que o herói ficou à beira da morte em vez de morrer. */
  rescues: number;
}

export type PlayerAction =
  | { type: 'choose'; choiceId: string }
  /** `technique`: id de um poder de técnica (Ataque Especial, Truque Sujo...). */
  | { type: 'attack'; targetId: string; weapon: 'melee' | 'ranged'; technique?: string }
  /** Magias de área ignoram `targetId`. */
  | { type: 'cast'; spellId: string; targetId?: string }
  /** Poder ativo sem alvo: cura ou proteção. Gasta o turno. */
  | { type: 'usePower'; powerId: string }
  /** Troca o elemento das magias (ação livre). */
  | { type: 'setElement'; element: DamageType }
  | { type: 'approach'; targetId: string }
  | { type: 'retreat' }
  | { type: 'defend' }
  | { type: 'examine'; targetId: string }
  | { type: 'flee' }
  /** Usa um consumível. Em combate, gasta o turno. */
  | { type: 'useItem'; itemId: string }
  /** Equipar, guardar e largar: só fora de combate. */
  | { type: 'equip'; itemId: string }
  | { type: 'unequip'; slot: EquipmentSlot }
  | { type: 'drop'; itemId: string }
  /** Subida de nível: escolher um dos poderes oferecidos, ou +1 num atributo. */
  | { type: 'choosePower'; powerId: string }
  | { type: 'raiseAttribute'; attribute: AttributeId };
