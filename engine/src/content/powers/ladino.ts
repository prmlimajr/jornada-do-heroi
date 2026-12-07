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
  // Ganhos automáticos: o Ataque Furtivo cresce com o nível.
  {
    id: 'furtivo-veterano',
    name: 'Ataque Furtivo +1d6',
    source: 'ladino',
    description: 'Você aprendeu onde ficam as artérias. Seu Ataque Furtivo causa +1d6.',
    effects: [{ type: 'sneakAttack' }],
  },
  {
    id: 'furtivo-mestre',
    name: 'Ataque Furtivo +1d6 (mestre)',
    source: 'ladino',
    description: 'Cada golpe pelas costas é uma lição de anatomia. Seu Ataque Furtivo causa +1d6.',
    effects: [{ type: 'sneakAttack' }],
  },
  {
    id: 'furtivo-letal',
    name: 'Ataque Furtivo +1d6 (letal)',
    source: 'ladino',
    description:
      'Poucos veem o golpe chegar; menos ainda o veem passar. Seu Ataque Furtivo causa +1d6.',
    effects: [{ type: 'sneakAttack' }],
  },
  {
    id: 'furtivo-lendario',
    name: 'Ataque Furtivo +2d6 (lendário)',
    source: 'ladino',
    description:
      'Contam que você matou um dragão sem que ele acordasse. Seu Ataque Furtivo causa +2d6.',
    effects: [{ type: 'sneakAttack' }, { type: 'sneakAttack' }],
  },
  // Poderes para escolher nos níveis mais altos.
  {
    id: 'precisao',
    name: 'Precisão',
    source: 'ladino',
    description: 'Golpes pequenos e certeiros. +1 no ataque com qualquer arma.',
    requires: { level: 4 },
    effects: [{ type: 'attack', amount: 1 }],
  },
  {
    id: 'golpe-baixo',
    name: 'Golpe Baixo',
    source: 'ladino',
    description: 'Gaste 2 PM num ataque para acertar onde mais dói: +2d6 no dano.',
    requires: { level: 5 },
    action: { kind: 'technique', cost: 2, weapon: 'any', extraDice: '2d6' },
    actionLabel: 'Golpe baixo',
  },
  {
    id: 'recuperacao-rapida',
    name: 'Recuperação Rápida',
    source: 'ladino',
    description:
      'Um gole, um curativo apertado, um sorriso torto. Gaste 3 PM e o turno para recuperar 2d8 PV + o seu nível.',
    requires: { level: 5 },
    action: { kind: 'heal', cost: 3, dice: '2d8', perLevel: 1 },
    actionLabel: 'Fazer um curativo rápido',
  },
  {
    id: 'tiro-certeiro',
    name: 'Tiro Certeiro',
    source: 'ladino',
    description: 'Gaste 2 PM num ataque à distância: +4 no ataque e +2d6 no dano.',
    requires: { level: 6, powers: ['mira-afiada'] },
    action: { kind: 'technique', cost: 2, weapon: 'ranged', attackBonus: 4, extraDice: '2d6' },
    actionLabel: 'Tiro certeiro',
  },
  {
    id: 'esquiva-sobrenatural',
    name: 'Esquiva Sobrenatural',
    source: 'ladino',
    description: 'Você parece estar sempre meio passo à frente do golpe. +2 na Defesa.',
    requires: { level: 7, powers: ['esquiva'] },
    effects: [{ type: 'defense', amount: 2 }],
  },
  {
    id: 'lamina-envenenada',
    name: 'Lâmina Envenenada',
    source: 'ladino',
    description: 'Gaste 3 PM num ataque corpo a corpo com a lâmina untada: +3d6 no dano.',
    requires: { level: 8 },
    action: { kind: 'technique', cost: 3, weapon: 'melee', extraDice: '3d6' },
    actionLabel: 'Lâmina envenenada',
  },
  {
    id: 'resiliencia',
    name: 'Resiliência',
    source: 'ladino',
    description: 'Você aprendeu a cair do jeito certo. +2 PV por nível.',
    requires: { level: 9 },
    effects: [{ type: 'maxHp', perLevel: 2 }],
  },
  {
    id: 'oportunista',
    name: 'Oportunista',
    source: 'ladino',
    description: 'Qualquer descuido do inimigo vira uma ferida. +3 no dano com armas.',
    requires: { level: 10 },
    effects: [{ type: 'damage', amount: 3 }],
  },
  {
    id: 'sombra-viva',
    name: 'Sombra Viva',
    source: 'ladino',
    description: 'Você some nas sombras mesmo no meio da luta. +4 em Furtividade e +1 na Defesa.',
    requires: { level: 12 },
    effects: [
      { type: 'skill', skill: 'furtividade', amount: 4 },
      { type: 'defense', amount: 1 },
    ],
  },
  {
    id: 'golpe-assassino',
    name: 'Golpe Assassino',
    source: 'ladino',
    description: 'Seu Ataque Furtivo causa +1d6 a mais.',
    requires: { level: 14, powers: ['furtivo-aprimorado'] },
    effects: [{ type: 'sneakAttack' }],
  },
];
