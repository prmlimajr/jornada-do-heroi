import type { Monster } from '../../combat/types';

/** Monstros de ND 3 a 6: chefes das masmorras procedurais. Valores iniciais; ajuste com `npm run sim`. */
export const monstersNd3to6: Monster[] = [
  {
    id: 'cavaleiro-sepulcral',
    name: 'cavaleiro sepulcral',
    plural: 'cavaleiros sepulcrais',
    article: 'o',
    description:
      'Uma armadura enferrujada que anda sozinha. Dentro do elmo, só uma luz fria e um ódio antigo.',
    nd: 3,
    hp: 36,
    defense: 17,
    initiative: 1,
    attacks: [
      { name: 'uma espada larga', kind: 'melee', bonus: 7, damage: '1d10+3', damageType: 'corte' },
    ],
    resistances: { corte: 3, perfuracao: 3, frio: 5 },
    weaknesses: ['impacto'],
    knowledge: { skill: 'misticismo', dc: 14 },
    xp: 90,
    treasure: 'dobro',
  },
  {
    id: 'necromante',
    name: 'necromante',
    plural: 'necromantes',
    article: 'o',
    description:
      'Um velho de manto puído e dedos manchados de tinta escura, cercado por um frio que não é do lugar.',
    nd: 5,
    hp: 45,
    defense: 15,
    initiative: 2,
    attacks: [
      { name: 'um raio sombrio', kind: 'ranged', bonus: 8, damage: '2d6+3', damageType: 'trevas' },
      { name: 'um cajado', kind: 'melee', bonus: 5, damage: '1d6+1', damageType: 'impacto' },
    ],
    resistances: { trevas: 10, frio: 5 },
    knowledge: { skill: 'misticismo', dc: 16 },
    xp: 160,
    treasure: 'dobro',
  },
  {
    id: 'chefe-goblin',
    name: 'chefe goblin',
    plural: 'chefes goblins',
    article: 'o',
    description:
      'Maior que os outros goblins, com uma coroa de latão torta e um machado roubado de algum lenhador.',
    nd: 3,
    hp: 32,
    defense: 16,
    initiative: 3,
    attacks: [
      { name: 'um machado', kind: 'melee', bonus: 7, damage: '1d10+3', damageType: 'corte' },
    ],
    knowledge: { skill: 'conhecimento', dc: 13 },
    xp: 90,
    treasure: 'dobro',
  },
  {
    id: 'ogro',
    name: 'ogro',
    plural: 'ogros',
    article: 'o',
    description:
      'Três metros de músculo e mau cheiro, arrastando uma clava feita de tronco. Lento para pensar, não para bater.',
    nd: 5,
    hp: 55,
    defense: 15,
    initiative: -1,
    attacks: [
      { name: 'uma clava enorme', kind: 'melee', bonus: 9, damage: '2d8+5', damageType: 'impacto' },
    ],
    knowledge: { skill: 'conhecimento', dc: 14 },
    xp: 160,
    treasure: 'dobro',
  },
  {
    id: 'lider-bandido',
    name: 'líder dos bandidos',
    plural: 'líderes dos bandidos',
    article: 'o',
    description:
      'Casaco bom demais para um ladrão, sorriso de quem já fugiu de três forcas. Luta sujo e bem.',
    nd: 3,
    hp: 34,
    defense: 17,
    initiative: 4,
    attacks: [
      { name: 'um sabre', kind: 'melee', bonus: 7, damage: '1d8+4', damageType: 'corte' },
      {
        name: 'uma besta de mão',
        kind: 'ranged',
        bonus: 6,
        damage: '1d8+2',
        damageType: 'perfuracao',
      },
    ],
    knowledge: { skill: 'intuicao', dc: 13 },
    xp: 90,
    treasure: 'dobro',
  },
  {
    id: 'mercenario-veterano',
    name: 'mercenário veterano',
    plural: 'mercenários veteranos',
    article: 'o',
    description:
      'Armadura completa, espada de duas mãos e a calma de quem já lutou em guerras de verdade.',
    nd: 5,
    hp: 50,
    defense: 19,
    initiative: 2,
    attacks: [
      { name: 'um montante', kind: 'melee', bonus: 9, damage: '2d6+5', damageType: 'corte' },
    ],
    knowledge: { skill: 'intuicao', dc: 15 },
    xp: 160,
    treasure: 'dobro',
  },
];
