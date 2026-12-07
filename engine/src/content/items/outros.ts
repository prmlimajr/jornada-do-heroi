import type { MaterialItem, TreasureItem } from '../../items/types';

/** Materiais: matéria-prima para o crafting (fase 12). Por ora só valem ouro. */
export const MATERIAIS: MaterialItem[] = [
  {
    id: 'fragmento-runico',
    category: 'material',
    name: 'fragmento rúnico',
    plural: 'fragmentos rúnicos',
    article: 'o',
    description:
      'Um caco de pedra com uma runa ainda morna. Alguém que entenda de magia pagaria por ele.',
    price: 10,
    slots: 0.5,
  },
  {
    id: 'po-de-osso',
    category: 'material',
    name: 'pó de osso',
    article: 'o',
    description: 'Ossos de morto-vivo moídos. Alquimistas usam em tinturas e unguentos estranhos.',
    price: 5,
    slots: 0.5,
  },
];

/** Tesouros: não servem para nada além de serem vendidos. */
export const TESOUROS: TreasureItem[] = [
  {
    id: 'anel-de-cobre',
    category: 'tesouro',
    name: 'anel de cobre',
    plural: 'anéis de cobre',
    article: 'o',
    description: 'Um anel simples, esverdeado pelo tempo.',
    price: 5,
    slots: 0,
  },
  {
    id: 'colar-de-prata',
    category: 'tesouro',
    name: 'colar de prata',
    article: 'o',
    description: 'Uma corrente fina de prata com um pingente em forma de lua.',
    price: 25,
    slots: 0,
  },
  {
    id: 'calice-de-prata',
    category: 'tesouro',
    name: 'cálice de prata',
    article: 'o',
    description: 'Um cálice de altar, gravado com orações a um deus esquecido.',
    price: 50,
    slots: 0.5,
  },
  {
    id: 'estatueta-de-jade',
    category: 'tesouro',
    name: 'estatueta de jade',
    plural: 'estatuetas de jade',
    article: 'a',
    description: 'Um sapo de jade do tamanho de um punho, com olhos de âmbar.',
    price: 150,
    slots: 0.5,
  },
  {
    id: 'gema-rubra',
    category: 'tesouro',
    name: 'gema rubra',
    plural: 'gemas rubras',
    article: 'a',
    description: 'Uma pedra vermelha lapidada que parece ter uma brasa presa lá dentro.',
    price: 400,
    slots: 0,
  },
  {
    id: 'coroa-antiga',
    category: 'tesouro',
    name: 'coroa antiga',
    plural: 'coroas antigas',
    article: 'a',
    description: 'Ouro batido e pedras foscas. O rei que a usou foi esquecido; o ouro, não.',
    price: 1000,
    slots: 1,
  },
];
