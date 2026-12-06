import type { CharacterClass } from '../../character/types';

export const arcanista: CharacterClass = {
  id: 'arcanista',
  name: 'Arcanista',
  description:
    'Estudioso das forças que movem o mundo. Frágil de corpo, mas capaz de dobrar ' +
    'a realidade com palavras e gestos: fogo, gelo e relâmpago obedecem à sua vontade.',
  keyAttribute: 'int',
  hp: { initial: 8, perLevel: 2 },
  proficiencies: ['simples'],
  startingItems: [
    { itemId: 'bordao', equip: true },
    { itemId: 'besta-leve', equip: true },
    { itemId: 'pocao-de-cura' },
    { itemId: 'tonico-arcano' },
    { itemId: 'racao', qty: 2 },
  ],
  spells: ['raio-arcano'],
  mpPerLevel: 6,
  skills: {
    fixed: ['misticismo', 'vontade'],
    choose: {
      count: 2,
      options: [
        'conhecimento',
        'cura',
        'diplomacia',
        'enganacao',
        'iniciativa',
        'intuicao',
        'oficio',
        'percepcao',
      ],
    },
  },
  features: [
    {
      level: 1,
      id: 'magias',
      name: 'Magias',
      description:
        'Conjura magias gastando PM. Começa com o Raio Arcano: 2d6 de fogo, frio ou ' +
        'eletricidade, com teste de Misticismo (Inteligência).',
    },
  ],
};
