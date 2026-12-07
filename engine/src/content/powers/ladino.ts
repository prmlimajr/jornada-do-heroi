import type { Power } from '../../powers/types';

/** Poderes do ladino: golpes no ponto fraco, agilidade e truques. */
export const PODERES_LADINO: Power[] = [
  {
    id: 'ataque-furtivo',
    name: 'Ataque Furtivo',
    source: 'ladino',
    description:
      '+1d6 de dano contra inimigos que ainda não agiram na rodada (mais lentos que você) ' +
      'ou que estão longe e não esperam o golpe.',
    effects: [{ type: 'sneakAttack' }],
  },
  {
    id: 'furtivo-aprimorado',
    name: 'Ataque Furtivo Aprimorado',
    source: 'ladino',
    description: 'Seu Ataque Furtivo passa a causar +1d6 a mais.',
    requires: { level: 3, powers: ['ataque-furtivo'] },
    effects: [{ type: 'sneakAttack' }],
  },
  {
    id: 'truque-sujo',
    name: 'Truque Sujo',
    source: 'ladino',
    description:
      'Areia nos olhos, um pisão no pé. Gaste 1 PM num ataque: se acertar, o alvo perde o ' +
      'próximo turno.',
    action: { kind: 'technique', cost: 1, weapon: 'any', stun: true },
    actionLabel: 'Truque sujo',
  },
  {
    id: 'esquiva',
    name: 'Esquiva',
    source: 'ladino',
    description: 'Você sempre está um passo fora do lugar onde o golpe cai. +2 na Defesa.',
    effects: [{ type: 'defense', amount: 2 }],
  },
  {
    id: 'passo-agil',
    name: 'Passo Ágil',
    source: 'ladino',
    description: 'Recuar e abrir distância não gasta o seu turno.',
    effects: [{ type: 'freeRetreat' }],
  },
  {
    id: 'mira-afiada',
    name: 'Mira Afiada',
    source: 'ladino',
    description: '+2 no ataque com armas à distância.',
    effects: [{ type: 'attack', amount: 2, weapon: 'ranged' }],
  },
  {
    id: 'maos-leves',
    name: 'Mãos Leves',
    source: 'ladino',
    description: 'Fechaduras, bolsos e sombras: +2 em Ladinagem e Furtividade.',
    effects: [
      { type: 'skill', skill: 'ladinagem', amount: 2 },
      { type: 'skill', skill: 'furtividade', amount: 2 },
    ],
  },
];
