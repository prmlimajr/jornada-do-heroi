/**
 * Escolhas de nível automáticas (idle com "escolher poderes sozinho" e simuladores):
 * o primeiro poder da lista de preferência da classe que estiver entre as opções.
 */
import { getClass } from '../content/classes';
import type { GameState, PlayerAction } from '../game/state';

/** Ordem de preferência dos poderes de cada classe (o idle e o simulador escolhem o primeiro disponível). */
export const POWER_PREFERENCE: Record<string, string[]> = {
  guerreiro: [
    'especializacao',
    'golpe-devastador',
    'segundo-folego',
    'pele-de-ferro',
    'vigor',
    'vigor-de-batalha',
    'especializacao-maior',
    'golpe-demolidor',
    'pele-de-aco',
    'folego-inesgotavel',
    'investida',
    'furia-do-veterano',
    'inabalavel',
    'vigor-maior',
    'defesa-instintiva',
    'golpe-firme',
  ],
  ladino: [
    'truque-sujo',
    'esquiva',
    'furtivo-aprimorado',
    'mira-afiada',
    'vigor',
    'precisao',
    'recuperacao-rapida',
    'golpe-baixo',
    'esquiva-sobrenatural',
    'resiliencia',
    'lamina-envenenada',
    'oportunista',
    'golpe-assassino',
    'vigor-maior',
    'defesa-instintiva',
    'golpe-firme',
  ],
  clerigo: [
    'escudo-da-fe',
    'arma-abencoada',
    'chama-sagrada',
    'foco-sagrado',
    'vigor',
    'cura-maior',
    'oracao-de-batalha',
    'martelo-divino',
    'protecao-divina',
    'escudo-da-fe-maior',
    'coluna-de-luz',
    'vigor-sagrado',
    'julgamento',
    'mente-serena',
    'vestes-sagradas',
    'vigor-maior',
    'defesa-instintiva',
  ],
  arcanista: [
    'armadura-arcana',
    'seta-infalivel',
    'explosao-arcana',
    'foco-arcano',
    'vigor',
    'escudo-mistico',
    'relampago',
    'regeneracao-mistica',
    'bola-de-fogo',
    'armadura-arcana-maior',
    'lanca-de-gelo',
    'foco-arcano-maior',
    'reserva-mistica',
    'reserva-mistica-maior',
    'raio-desintegrador',
    'chuva-de-meteoros',
    'vigor-maior',
    'defesa-instintiva',
  ],
};

export const preferred = (classId: string, options: string[]): string => {
  const order = POWER_PREFERENCE[classId] ?? [];
  return order.find((id) => options.includes(id)) ?? options[0]!;
};

/** A ação que resolve a primeira escolha de nível pendente, ou null se não houver. */
export function levelUpAction(state: GameState): PlayerAction | null {
  const pending = state.pendingChoices[0];
  if (!pending) return null;
  if (pending.kind === 'power') {
    return { type: 'choosePower', powerId: preferred(state.character.classId, pending.options) };
  }
  return { type: 'raiseAttribute', attribute: getClass(state.character.classId)!.keyAttribute };
}
