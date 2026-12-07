import type { PlayerAction } from '../game/state';

/** Estilo da auto-exploração: quanto risco o herói aceita. */
export type IdleStyle = 'cautelosa' | 'equilibrada' | 'agressiva';

/** Ajustes do idle, guardados na jornada (`GameState.idle`). */
export interface IdleSettings {
  /** A auto-exploração estava ligada (é o que faz o progresso offline acontecer). */
  active: boolean;
  style: IdleStyle;
  /** Escolher poderes e atributos sozinho; senão, a subida de nível pausa. */
  autoLevelUp: boolean;
  /** Viajar sozinho para a próxima região quando o nível permitir; senão, pausa. */
  travel: boolean;
  /** Milissegundos entre ações com a tela aberta. */
  speedMs: number;
}

export const IDLE_SPEEDS = [
  { ms: 1500, label: 'lenta' },
  { ms: 700, label: 'normal' },
  { ms: 250, label: 'rápida' },
  { ms: 60, label: 'turbo' },
] as const;

export const defaultIdleSettings = (): IdleSettings => ({
  active: false,
  style: 'equilibrada',
  autoLevelUp: false,
  travel: false,
  speedMs: 700,
});

/** Limites de cada estilo, em fração dos PV máximos. */
export interface IdleProfile {
  label: string;
  description: string;
  /** Bebe poção (em combate e fora dele) abaixo disto. */
  potionBelow: number;
  /** Foge do combate abaixo disto (se der para fugir). */
  fleeBelow: number;
  /** Sem poção e abaixo disto, volta e sai da masmorra. */
  retreatBelow: number;
  /** Poções de cura que tenta manter na mochila. */
  potionTarget: number;
  /** Níveis acima do mínimo da próxima região antes de partir para ela. */
  travelMargin: number;
  /** Na masmorra avulsa, desce mais fundo depois do chefe (os outros estilos pausam). */
  descend: boolean;
}

export const IDLE_PROFILES: Record<IdleStyle, IdleProfile> = {
  cautelosa: {
    label: 'Cautelosa',
    description: 'Bebe poção cedo, foge com 40% dos PV e sai da masmorra com metade dos PV.',
    potionBelow: 0.6,
    fleeBelow: 0.4,
    retreatBelow: 0.5,
    potionTarget: 4,
    travelMargin: 1,
    descend: false,
  },
  equilibrada: {
    label: 'Equilibrada',
    description: 'Bebe poção com metade dos PV, foge com 30% e sai da masmorra com 35%.',
    potionBelow: 0.5,
    fleeBelow: 0.3,
    retreatBelow: 0.35,
    potionTarget: 3,
    travelMargin: 0,
    descend: false,
  },
  agressiva: {
    label: 'Agressiva',
    description: 'Luta até 20% dos PV, só sai da masmorra com 25% e desce mais fundo.',
    potionBelow: 0.4,
    fleeBelow: 0.2,
    retreatBelow: 0.25,
    potionTarget: 2,
    travelMargin: 0,
    descend: true,
  },
};

/** Por que o idle parou e passou a vez ao jogador. */
export type IdlePauseReason =
  /** A jornada terminou. */
  | 'fim'
  /** Cena marcada `important` ou escrita à mão: a escolha é do jogador. */
  | 'importante'
  /** Subida de nível com escolha (e "escolher sozinho" desligado). */
  | 'nivel'
  /** Pronto para a próxima região (e "viajar sozinho" desligado). */
  | 'regiao'
  /** Decisão que encerra a jornada (sair da masmorra avulsa). */
  | 'saida'
  /** Offline: a próxima ação mataria o herói; ele parou antes. */
  | 'perigo'
  /** Nada que a política saiba fazer aqui. */
  | 'travado';

export type IdleDecision =
  | { kind: 'act'; action: PlayerAction; label: string }
  | { kind: 'pause'; reason: IdlePauseReason; text: string };
