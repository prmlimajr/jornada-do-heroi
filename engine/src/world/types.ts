import type { Scene } from '../scenes/types';
import type { MonsterPool, ThemeMonster } from './dungeon/types';

/** Masmorras de uma região: o tema (texto) e os monstros da faixa de nível. */
export interface RegionDungeon extends MonsterPool {
  theme: string;
}

/** Bichos de uma missão de caça: "lobos atrozes". */
export interface Hunt {
  /** Plural, sem artigo: "lobos atrozes". */
  label: string;
  monsters: string[];
}

/** Textos da cidade de uma região. */
export interface CityTexts {
  name: string;
  /** Primeira chegada. */
  arrival: string;
  /** Na praça, ao voltar. */
  square: string;
  shop: string;
  tavern: string;
  temple: string;
  gate: string;
  roads: string;
}

/**
 * Região do mapa-múndi (content/world/regions.ts). Cada uma cobre 4 níveis, tem uma cidade
 * (loja, taverna, templo), masmorras com os monstros da faixa e estradas para as vizinhas.
 */
export interface Region {
  id: string;
  name: string;
  description: string;
  /** Faixa de nível (e de ND das masmorras): [mínimo, máximo]. */
  levels: [number, number];
  city: CityTexts;
  /** Quem pede missões aqui, com artigo: "a moleira Dalva". */
  givers: string[];
  rumors: string[];
  dungeons: RegionDungeon[];
  hunts: Hunt[];
  /** Quem ataca na estrada para cá. */
  road: ThemeMonster[];
  /** Itens à venda na loja. */
  shop: string[];
  /** Regiões ligadas por estrada. */
  neighbors: string[];
}

export type QuestKind = 'limpar' | 'recuperar' | 'cacar' | 'entregar';

export interface Quest {
  /** "q1", "q2"... único na jornada. */
  id: string;
  kind: QuestKind;
  title: string;
  text: string;
  giver: string;
  /** Região onde a missão foi oferecida. */
  regionId: string;
  nd: number;
  reward: { gold: number; xp: number };
  progress: number;
  goal: number;
  /** Objetivo cumprido; falta entregar numa taverna. */
  done: boolean;
  /** Masmorra da missão (limpar, recuperar). Gerada ao chegar lá, sempre igual. */
  dungeon?: { seed: number; theme: string; name: string; object?: string };
  /** Monstros que contam para uma missão de caça. */
  hunt?: Hunt;
  /** Região de destino de uma entrega. */
  deliverTo?: string;
}

/** O herói no mapa-múndi: região, missões e viagem. Fica em `GameState.world`. */
export interface WorldState {
  regionId: string;
  /** Regiões já visitadas, na ordem. */
  visited: string[];
  /** Está na cidade (false durante expedições e viagens). Ao chegar, o quadro de missões muda. */
  inCity: boolean;
  /** Missões aceitas (até MAX_QUESTS), cumpridas ou não. */
  quests: Quest[];
  /** Missões no quadro da taverna. */
  offers: Quest[];
  nextQuest: number;
  /** Expedições feitas; numera o prefixo das masmorras ("m1", "m2"...). */
  expeditions: number;
  questsDone: number;
  /** Evento na estrada durante uma viagem: destino e cenas geradas. */
  road: { to: string; scenes: Record<string, Scene> } | null;
}
