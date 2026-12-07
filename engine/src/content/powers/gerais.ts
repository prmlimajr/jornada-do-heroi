import type { Power } from '../../powers/types';

/** Poderes que qualquer classe pode escolher. */
export const PODERES_GERAIS: Power[] = [
  {
    id: 'vigor',
    name: 'Vigor',
    source: 'geral',
    description: '+1 PV por nível (vale também para os níveis que você já tem).',
    effects: [{ type: 'maxHp', perLevel: 1 }],
  },
  {
    id: 'reflexos-rapidos',
    name: 'Reflexos Rápidos',
    source: 'geral',
    description: '+4 em Iniciativa. Agir primeiro costuma decidir a luta.',
    effects: [{ type: 'skill', skill: 'iniciativa', amount: 4 }],
  },
  {
    id: 'olhos-atentos',
    name: 'Olhos Atentos',
    source: 'geral',
    description: '+2 em Percepção e Intuição.',
    effects: [
      { type: 'skill', skill: 'percepcao', amount: 2 },
      { type: 'skill', skill: 'intuicao', amount: 2 },
    ],
  },
];
