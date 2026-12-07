import type { SkillId } from '../character/skills';
import type { Distance } from '../combat/types';

/**
 * Condições: decidem se uma escolha aparece ou qual variação de texto usar.
 * Para adicionar um tipo novo: inclua aqui, trate em conditions.ts e no validador.
 */
export type Condition =
  /** Flag com valor >= min (padrão 1). */
  | { type: 'flag'; flag: string; min?: number }
  | { type: 'not'; condition: Condition }
  | { type: 'any'; conditions: Condition[] }
  | { type: 'class'; classId: string }
  | { type: 'race'; raceId: string }
  | { type: 'trained'; skill: SkillId }
  /** A cena atual já tinha sido visitada antes. */
  | { type: 'revisit' }
  /** Tem pelo menos `qty` (padrão 1) do item no inventário. */
  | { type: 'hasItem'; itemId: string; qty?: number }
  /** A cena já foi visitada alguma vez. */
  | { type: 'visited'; sceneId: string }
  /** Tem pelo menos `amount` de ouro. */
  | { type: 'gold'; amount: number };

/**
 * Efeitos: o que acontece ao entrar numa cena ou ao resolver uma escolha.
 * Para adicionar um tipo novo: inclua aqui, trate em effects.ts e no validador.
 */
export type Effect =
  | { type: 'setFlag'; flag: string; value?: number }
  | { type: 'addXp'; amount: number }
  | { type: 'addGold'; amount: number }
  /** Dano em notação de dados, ex.: "1d6". `cause` aparece no resumo se o herói morrer. */
  | { type: 'damage'; dice: string; cause?: string }
  /** Cura em notação de dados, ou "full". */
  | { type: 'heal'; dice: string }
  /** Recupera PM em notação de dados, ou "full". */
  | { type: 'restoreMp'; dice: string }
  /** Dá um item. Sem espaço no inventário, o item fica para trás. */
  | { type: 'addItem'; itemId: string; qty?: number }
  /** Tira um item (se houver), desequipando se preciso. */
  | { type: 'removeItem'; itemId: string; qty?: number }
  /** Rola uma tabela de loot (content/tables/loot.ts). */
  | { type: 'rollLoot'; table: string; times?: number }
  | { type: 'endAdventure'; result: 'victory' | 'retreat' }
  /** Aplica `then` se todas as condições forem verdadeiras; senão, `else`. */
  | { type: 'if'; when: Condition[]; then: Effect[]; else?: Effect[] }
  /** Loja: compra uma unidade pelo preço (se couber na mochila) ou vende uma (não equipada). */
  | { type: 'buy'; itemId: string; price: number }
  | { type: 'sell'; itemId: string; price: number }
  /** Missões do mundo (world/quests.ts): aceitar do quadro, desistir ou receber a recompensa. */
  | { type: 'quest'; action: 'accept' | 'abandon' | 'claim'; questId: string }
  /** Chegada à cidade de uma região: renova o quadro de missões e conclui entregas. */
  | { type: 'arrive'; regionId: string };

export interface TextVariant {
  text: string;
  /** Todas precisam ser verdadeiras. A primeira variação que casar é usada. */
  when?: Condition[];
}

export interface Outcome {
  text?: string;
  effects?: Effect[];
  /** Inicia um combate. A cena só muda quando ele terminar (veja `victory` e `fled`). */
  combat?: CombatSpec;
  /** Cena seguinte. Sem `next`, o herói continua na cena atual. Ignorado se houver `combat`. */
  next?: string;
  /** Gera uma masmorra nova e entra nela (no lugar de `next`). */
  dungeon?: DungeonSpec;
  /** Viaja para a cidade de uma região (content/world), com chance de evento na estrada. */
  travel?: string;
}

export interface DungeonSpec {
  /** Tema (content/dungeons). Padrão: sorteado. */
  theme?: string;
  /** ND alvo. Padrão: o da masmorra atual + 1, ou o nível do herói. */
  nd?: number;
  /** Masmorra de uma missão aceita (id em `world.quests`). */
  quest?: string;
}

export interface EncounterEnemy {
  /** Id do monstro em content/monsters. */
  monster: string;
  /** Id da instância; padrão: "<monstro>-<n>". Use para `victoryWhen`. */
  id?: string;
  count?: number;
  /** Padrão: "perto". */
  distance?: Distance;
}

export interface CombatSpec {
  enemies: EncounterEnemy[];
  /** O que acontece ao vencer. O XP dos inimigos é dado automaticamente. */
  victory: Outcome;
  /** O que acontece ao fugir. Sem isto, o herói fica na cena atual. */
  fled?: Outcome;
  /** Padrão: true. */
  canFlee?: boolean;
  /** Luta contra um chefe: conta em `stats.bossesDefeated` (e no legado). */
  boss?: boolean;
  /** Vitória ao derrubar só estes inimigos (ids de instância). Padrão: todos. */
  victoryWhen?: string[];
}

export interface Choice {
  id: string;
  /** Texto fixo ou variações, como o texto da cena. */
  label: string | TextVariant[];
  /** Todas precisam ser verdadeiras para a escolha aparecer. */
  requires?: Condition[];
  /** Se presente, a escolha aparece desabilitada com este texto quando `requires` falha. */
  lockedLabel?: string;
  /** Some depois de usada uma vez. */
  once?: boolean;
  check?: { skill: SkillId; dc: number };
  success: Outcome;
  /** Obrigatório quando há `check`. */
  failure?: Outcome;
}

export interface Scene {
  id: string;
  /** Texto fixo ou variações; a primeira variação cujo `when` casar é usada. */
  text: string | TextVariant[];
  choices: Choice[];
  onEnter?: Effect[];
  tags?: string[];
}

export interface Adventure {
  id: string;
  name: string;
  /** Cena inicial. Ignorada em aventuras procedurais e no mundo. */
  startSceneId: string;
  /** A aventura é uma masmorra gerada na hora (world/dungeon). */
  procedural?: DungeonSpec;
  /** A aventura é o mapa-múndi: começa na cidade da primeira região (world/). */
  world?: boolean;
}

export type SceneLookup = (id: string) => Scene | undefined;
