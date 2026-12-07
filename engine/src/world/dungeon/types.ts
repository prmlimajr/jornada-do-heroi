import type { Scene } from '../../scenes/types';

/** Um lugar descrito em texto: nome com artigo ("a galeria dos nichos") e descrição. */
export interface Place {
  name: string;
  text: string;
}

/** Monstro de um tema, com peso no sorteio dos encontros comuns (padrão 1). */
export interface ThemeMonster {
  id: string;
  weight?: number;
}

/**
 * Tema de masmorra: só texto e listas. O gerador (world/dungeon/generate.ts) combina as peças.
 * Tema novo: crie o arquivo em content/dungeons/ e registre em content/dungeons/index.ts.
 */
export interface DungeonTheme {
  id: string;
  /** Nome curto do tema, para a UI: "Cripta", "Caverna". */
  label: string;
  /** O nome da masmorra junta um início e um fim: "As Catacumbas" + "de Vel-Arun". */
  names: { start: string[]; end: string[] };
  /** Texto ao chegar (antes da sala de entrada). */
  arrival: string[];
  entrance: Place[];
  /** Salas comuns. Precisa de pelo menos 14 (o máximo de salas comuns numa masmorra). */
  rooms: Place[];
  boss: Place[];
  /** Passagens entre salas, prontas para "Seguir ...": "pela escada em caracol". */
  passages: string[];
  /** Frases antes da lista de inimigos de um encontro: "Algo se mexe no escuro." */
  encounterIntros: string[];
  /** Monstros dos encontros comuns. */
  monsters: ThemeMonster[];
  /** Chefes possíveis; o gerador escolhe o de ND mais alto que caiba no encontro final. */
  bosses: string[];
  /** Texto ao sair pela entrada. */
  leave: string;
}

export type RoomKind =
  'entrada' | 'corredor' | 'combate' | 'armadilha' | 'tesouro' | 'enigma' | 'evento' | 'chefe';

/** Uma sala gerada. A masmorra é uma árvore: cada sala tem um pai (menos a entrada). */
export interface DungeonRoom {
  /** Cena da sala. */
  sceneId: string;
  /** Cena que guarda a sala (encontro, armadilha, enigma), se houver. */
  gateId: string | null;
  /** Flag que marca a sala como liberada (guarda vencida ou contornada). */
  clearFlag: string | null;
  name: string;
  kind: RoomKind;
  parent: number | null;
  /** Como se chega aqui a partir do pai: "pela escada em caracol". */
  passage: string;
  children: number[];
}

/** Monstros de uma masmorra: os do tema, ou os de uma região (content/world/regions.ts). */
export interface MonsterPool {
  monsters: ThemeMonster[];
  bosses: string[];
}

/** Missão ligada a uma masmorra: vencer o chefe ("limpar") ou achar um objeto ("recuperar"). */
export interface DungeonQuest {
  id: string;
  kind: 'limpar' | 'recuperar';
  /** Objeto a recuperar, com artigo: "o anel da viúva". */
  object?: string;
}

/** Masmorra atual, guardada no GameState com as cenas já geradas. */
export interface DungeonState {
  /** Prefixo dos ids das cenas e flags: "m1", "m2"... */
  id: string;
  name: string;
  themeId: string;
  /** ND alvo dos encontros. */
  nd: number;
  /** Quantas masmorras o herói já atravessou nesta jornada, contando esta. */
  depth: number;
  seed: number;
  startSceneId: string;
  rooms: DungeonRoom[];
  scenes: Record<string, Scene>;
  /** Cena para onde a saída leva (a cidade da região). Sem isto, sair encerra a jornada. */
  returnTo?: string;
  quest?: DungeonQuest;
}
