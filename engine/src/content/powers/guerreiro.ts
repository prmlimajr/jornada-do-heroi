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
  // Ganhos automáticos (features da classe).
  {
    id: 'veterano',
    name: 'Veterano',
    source: 'guerreiro',
    description: 'Você já sobreviveu a muitas lutas. +1 no ataque e +2 no dano com armas.',
    effects: [
      { type: 'attack', amount: 1 },
      { type: 'damage', amount: 2 },
    ],
  },
  {
    id: 'mestre-de-armas',
    name: 'Mestre de Armas',
    source: 'guerreiro',
    description: 'Qualquer arma vira extensão do seu braço. +1 no ataque e +3 no dano com armas.',
    effects: [
      { type: 'attack', amount: 1 },
      { type: 'damage', amount: 3 },
    ],
  },
  {
    id: 'campeao',
    name: 'Campeão',
    source: 'guerreiro',
    description: 'Seu nome é cantado nas tavernas. +1 no ataque, +3 no dano e +1 na Defesa.',
    effects: [
      { type: 'attack', amount: 1 },
      { type: 'damage', amount: 3 },
      { type: 'defense', amount: 1 },
    ],
  },
  {
    id: 'lenda-de-guerra',
    name: 'Lenda de Guerra',
    source: 'guerreiro',
    description:
      'Exércitos recuam quando você entra no campo. +2 no ataque e +4 no dano com armas.',
    effects: [
      { type: 'attack', amount: 2 },
      { type: 'damage', amount: 4 },
    ],
  },
  // Poderes para escolher nos níveis mais altos.
  {
    id: 'investida',
    name: 'Investida',
    source: 'guerreiro',
    description:
      'Gaste 2 PM num ataque: você avança com todo o peso do corpo. +2 no ataque e +2d6 no dano.',
    requires: { level: 4 },
    action: { kind: 'technique', cost: 2, weapon: 'melee', attackBonus: 2, extraDice: '2d6' },
    actionLabel: 'Investida',
  },
  {
    id: 'vigor-de-batalha',
    name: 'Vigor de Batalha',
    source: 'guerreiro',
    description: 'Músculo, couro grosso e teimosia. +2 PV por nível.',
    requires: { level: 5 },
    effects: [{ type: 'maxHp', perLevel: 2 }],
  },
  {
    id: 'golpe-atordoante',
    name: 'Golpe Atordoante',
    source: 'guerreiro',
    description: 'Gaste 3 PM num ataque corpo a corpo: se acertar, o alvo perde o próximo turno.',
    requires: { level: 6 },
    action: { kind: 'technique', cost: 3, weapon: 'melee', stun: true },
    actionLabel: 'Golpe atordoante',
  },
  {
    id: 'determinacao',
    name: 'Determinação',
    source: 'guerreiro',
    description: 'Dor, medo e cansaço são problemas para depois. +3 em Fortitude e Vontade.',
    requires: { level: 6 },
    effects: [
      { type: 'skill', skill: 'fortitude', amount: 3 },
      { type: 'skill', skill: 'vontade', amount: 3 },
    ],
  },
  {
    id: 'olho-de-atirador',
    name: 'Olho de Atirador',
    source: 'guerreiro',
    description:
      'Lanças, machadinhas e flechas também são armas de guerreiro. +2 no ataque e +2 no dano à distância.',
    requires: { level: 3 },
    effects: [
      { type: 'attack', amount: 2, weapon: 'ranged' },
      { type: 'damage', amount: 2, weapon: 'ranged' },
    ],
  },
  {
    id: 'golpe-demolidor',
    name: 'Golpe Demolidor',
    source: 'guerreiro',
    description: 'Gaste 4 PM num ataque corpo a corpo para somar +3d8 ao dano.',
    requires: { level: 7, powers: ['golpe-devastador'] },
    action: { kind: 'technique', cost: 4, weapon: 'melee', extraDice: '3d8' },
    actionLabel: 'Golpe demolidor',
  },
  {
    id: 'especializacao-maior',
    name: 'Especialização Maior',
    source: 'guerreiro',
    description: '+3 no dano de ataques corpo a corpo, somado à Especialização em Armas.',
    requires: { level: 8, powers: ['especializacao'] },
    effects: [{ type: 'damage', amount: 3, weapon: 'melee' }],
  },
  {
    id: 'folego-inesgotavel',
    name: 'Fôlego Inesgotável',
    source: 'guerreiro',
    description: 'Gaste 4 PM e o turno para recuperar 3d8 PV + o dobro do seu nível.',
    requires: { level: 8, powers: ['segundo-folego'] },
    action: { kind: 'heal', cost: 4, dice: '3d8', perLevel: 2 },
    actionLabel: 'Recuperar o fôlego de verdade',
  },
  {
    id: 'pele-de-aco',
    name: 'Pele de Aço',
    source: 'guerreiro',
    description: 'Lâminas resvalam como se batessem em armadura. +2 na Defesa.',
    requires: { level: 9, powers: ['pele-de-ferro'] },
    effects: [{ type: 'defense', amount: 2 }],
  },
  {
    id: 'furia-do-veterano',
    name: 'Fúria do Veterano',
    source: 'guerreiro',
    description: 'Gaste 6 PM num ataque: +5 no ataque e +4d8 no dano.',
    requires: { level: 11 },
    action: { kind: 'technique', cost: 6, weapon: 'any', attackBonus: 5, extraDice: '4d8' },
    actionLabel: 'Fúria do veterano',
  },
  {
    id: 'muralha',
    name: 'Muralha',
    source: 'guerreiro',
    description: 'Quando você se defende, nada passa. +4 a mais ao se defender e +1 na Defesa.',
    requires: { level: 12, powers: ['postura-defensiva'] },
    effects: [
      { type: 'defendBonus', amount: 4 },
      { type: 'defense', amount: 1 },
    ],
  },
  {
    id: 'inabalavel',
    name: 'Inabalável',
    source: 'guerreiro',
    description: 'Você aguenta o que derrubaria um gigante. +3 PV por nível.',
    requires: { level: 14, powers: ['vigor-de-batalha'] },
    effects: [{ type: 'maxHp', perLevel: 3 }],
  },
];
