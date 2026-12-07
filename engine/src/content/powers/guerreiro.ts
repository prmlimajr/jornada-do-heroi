import type { Power } from '../../powers/types';

/** Poderes do guerreiro: golpes fortes, resistência e proteção. */
export const PODERES_GUERREIRO: Power[] = [
  {
    id: 'ataque-especial',
    name: 'Ataque Especial',
    source: 'guerreiro',
    description: 'Gaste 1 PM num ataque para receber +4 no teste de ataque.',
    action: { kind: 'technique', cost: 1, weapon: 'any', attackBonus: 4 },
    actionLabel: 'Ataque especial',
  },
  {
    id: 'golpe-devastador',
    name: 'Golpe Devastador',
    source: 'guerreiro',
    description: 'Gaste 2 PM num ataque corpo a corpo para somar +1d8 ao dano.',
    action: { kind: 'technique', cost: 2, weapon: 'melee', extraDice: '1d8' },
    actionLabel: 'Golpe devastador',
  },
  {
    id: 'segundo-folego',
    name: 'Segundo Fôlego',
    source: 'guerreiro',
    description:
      'No meio da luta, você respira fundo e ignora a dor. Gaste 2 PM e o turno para ' +
      'recuperar 1d8 PV + o seu nível.',
    action: { kind: 'heal', cost: 2, dice: '1d8', perLevel: 1 },
    actionLabel: 'Recuperar o fôlego',
  },
  {
    id: 'especializacao',
    name: 'Especialização em Armas',
    source: 'guerreiro',
    description: 'Anos de treino com a lâmina: +2 no dano de ataques corpo a corpo.',
    effects: [{ type: 'damage', amount: 2, weapon: 'melee' }],
  },
  {
    id: 'postura-defensiva',
    name: 'Postura Defensiva',
    source: 'guerreiro',
    description: 'Quando você se defende, a Defesa sobe +8 em vez de +5.',
    effects: [{ type: 'defendBonus', amount: 3 }],
  },
  {
    id: 'pele-de-ferro',
    name: 'Pele de Ferro',
    source: 'guerreiro',
    description: 'Cicatrizes sobre cicatrizes. +2 na Defesa.',
    requires: { level: 3 },
    effects: [{ type: 'defense', amount: 2 }],
  },
];
