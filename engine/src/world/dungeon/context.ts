import type { Monster } from '../../combat/types';
import type { Rng } from '../../core/rng';
import type { Choice, Effect, EncounterEnemy, Outcome, TextVariant } from '../../scenes/types';
import type { DungeonRoom, DungeonTheme } from './types';

/** O que um modelo de sala (ou evento) recebe do gerador. */
export interface RoomContext {
  rng: Rng;
  theme: DungeonTheme;
  /** ND alvo da masmorra. */
  nd: number;
  room: DungeonRoom;
  /** Cena da sala de onde se chega (para onde se volta ao fugir). Na entrada, a própria sala. */
  parentSceneId: string;
  /** O chefe da masmorra (para dicas em eventos). */
  boss: Monster;
  /** Nome de uma flag própria desta sala: "m1.s3.<nome>". */
  flag: (name: string) => string;
  /** CD dos testes da masmorra (12 + ND), com um ajuste opcional. */
  dc: (extra?: number) => number;
  /** Orçamento de ND de um encontro comum cheio (multiplique por ½ ou ¾ para variar). */
  combatBudget: number;
  /** Orçamento de ND do encontro do chefe. */
  bossBudget: number;
  /** Dados de dano de armadilhas e perigos, conforme o ND. */
  hazard: () => string;
  /** Tabela de loot da faixa de ND. */
  lootTable: string;
  /** XP de um desafio vencido sem combate. */
  xp: number;
  /** Libera a sala: marca a flag da guarda e entra na sala. Só vale em salas com guarda. */
  pass: (text?: string, effects?: Effect[]) => Outcome;
  /** Monta um encontro com os monstros do tema, somando no máximo `budget` de ND. */
  encounter: (budget: number, options?: { boss?: boolean }) => EncounterEnemy[];
  /** "dois esqueletos e um zumbi". */
  describe: (enemies: readonly EncounterEnemy[]) => string;
}

/** O que um modelo de sala devolve. O gerador junta a descrição, as saídas e a volta. */
export interface RoomContent {
  /** Texto da sala depois da descrição do lugar. */
  text?: string;
  /** Variações que valem antes do texto padrão (ex.: inimigos ainda na sala). */
  variants?: TextVariant[];
  choices: Choice[];
  /** Cena que guarda a sala. O gerador acrescenta "Voltar". Precisa usar `pass` ou `flag`. */
  gate?: { text: string | TextVariant[]; choices: Choice[] };
}

/** Evento aleatório de masmorra: ocupa uma sala do tipo "evento". */
export interface DungeonEvent {
  id: string;
  /** Peso no sorteio. */
  weight: number;
  build: (ctx: RoomContext) => RoomContent;
}
