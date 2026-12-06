import type { Monster } from '../../combat/types';

/** Monstros de ND ¼ a 2. Valores iniciais; ajuste com `npm run sim`. */
export const monstersNd0to2: Monster[] = [
  {
    id: 'rato-gigante',
    name: 'rato gigante',
    article: 'o',
    description: 'Um rato do tamanho de um cão, sarnento e faminto, com dentes amarelos e longos.',
    nd: 0.25,
    hp: 6,
    defense: 12,
    initiative: 3,
    attacks: [
      { name: 'uma mordida', kind: 'melee', bonus: 3, damage: '1d4', damageType: 'perfuracao' },
    ],
    weaknesses: ['fogo'],
    knowledge: { skill: 'sobrevivencia', dc: 10 },
    xp: 10,
    // Animal: não carrega nada.
    treasure: 'nenhum',
  },
  {
    id: 'goblin-arqueiro',
    name: 'goblin arqueiro',
    article: 'o',
    description:
      'Pequeno, verde e traiçoeiro. Prefere atirar de longe e fugir quando a coisa aperta.',
    nd: 0.5,
    hp: 7,
    defense: 14,
    initiative: 4,
    attacks: [
      { name: 'um arco curto', kind: 'ranged', bonus: 4, damage: '1d6', damageType: 'perfuracao' },
      { name: 'uma faca', kind: 'melee', bonus: 2, damage: '1d4', damageType: 'perfuracao' },
    ],
    knowledge: { skill: 'conhecimento', dc: 10 },
    xp: 15,
  },
  {
    id: 'esqueleto',
    name: 'esqueleto',
    article: 'o',
    description:
      'Ossos amarelados presos por magia antiga. Lâminas passam entre as costelas sem achar carne.',
    nd: 0.5,
    hp: 10,
    defense: 13,
    initiative: 1,
    attacks: [
      {
        name: 'uma espada enferrujada',
        kind: 'melee',
        bonus: 4,
        damage: '1d6+1',
        damageType: 'corte',
      },
    ],
    resistances: { corte: 2, perfuracao: 2, frio: 5 },
    weaknesses: ['impacto'],
    knowledge: { skill: 'misticismo', dc: 12 },
    xp: 20,
  },
  {
    id: 'aldo-enfeiticado',
    name: 'Aldo',
    article: '',
    description:
      'O moleiro, com olhos verdes e vazios. Não é mau: está preso a uma vontade que não é a dele.',
    nd: 1,
    hp: 14,
    defense: 11,
    initiative: 0,
    attacks: [
      { name: 'um castiçal', kind: 'melee', bonus: 3, damage: '1d4+1', damageType: 'impacto' },
    ],
    knowledge: { skill: 'intuicao', dc: 12 },
    xp: 20,
    // Vítima, não inimigo: não há o que saquear.
    treasure: 'nenhum',
  },
  {
    id: 'caveira-sussurrante',
    name: 'caveira sussurrante',
    article: 'a',
    description:
      'Um crânio coberto de runas que flutua sobre o altar e cospe chamas verdes. É ela que ' +
      'sussurra no ouvido de Aldo.',
    nd: 2,
    hp: 9,
    defense: 13,
    initiative: 2,
    attacks: [
      { name: 'uma chama verde', kind: 'ranged', bonus: 4, damage: '1d6+1', damageType: 'trevas' },
    ],
    resistances: { perfuracao: 3, trevas: 10 },
    weaknesses: ['impacto'],
    knowledge: { skill: 'misticismo', dc: 13 },
    xp: 40,
  },
];
