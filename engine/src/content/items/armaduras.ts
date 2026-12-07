import type { ArmorItem, ShieldItem } from '../../items/types';

/** Armaduras e escudos. `penalty` afeta Acrobacia, Furtividade e Ladinagem. */
export const ARMADURAS: ArmorItem[] = [
  {
    id: 'couro',
    category: 'armadura',
    name: 'armadura de couro',
    article: 'a',
    description: 'Peças de couro fervido presas por tiras. Protege pouco, mas não atrapalha.',
    price: 20,
    slots: 2,
    defense: 2,
    heavy: false,
    penalty: 0,
  },
  {
    id: 'couro-batido',
    category: 'armadura',
    name: 'couro batido',
    article: 'o',
    description:
      'Couro reforçado com rebites de metal. Um bom meio-termo para quem precisa se mover.',
    price: 35,
    slots: 2,
    defense: 3,
    heavy: false,
    penalty: 1,
  },
  {
    id: 'camisao-de-cota',
    category: 'armadura',
    name: 'camisão de cota',
    article: 'o',
    description:
      'Uma camisa de anéis de metal entrelaçados que vai até as coxas. Tilinta a cada passo.',
    price: 150,
    slots: 2,
    defense: 4,
    heavy: false,
    penalty: 2,
  },
  {
    id: 'brunea',
    category: 'armadura',
    name: 'brunea',
    article: 'a',
    description:
      'Couro coberto de escamas de metal, pesada e barulhenta. Com ela, a agilidade não ' +
      'protege mais ninguém.',
    price: 50,
    slots: 5,
    defense: 5,
    heavy: true,
    penalty: 2,
  },
  {
    id: 'meia-armadura',
    category: 'armadura',
    name: 'meia armadura',
    article: 'a',
    description:
      'Placas de aço sobre o peito e os ombros, cota de malha no resto. Pesada, mas segura.',
    price: 600,
    slots: 5,
    defense: 6,
    heavy: true,
    penalty: 3,
  },
  {
    id: 'armadura-completa',
    category: 'armadura',
    name: 'armadura completa',
    article: 'a',
    description:
      'Aço da cabeça aos pés, feito sob medida por um armeiro de verdade. Quem está dentro quase não sente os golpes.',
    price: 1500,
    slots: 5,
    defense: 8,
    heavy: true,
    penalty: 5,
  },
];

export const ESCUDOS: ShieldItem[] = [
  {
    id: 'escudo-leve',
    category: 'escudo',
    name: 'escudo leve',
    article: 'o',
    description: 'Um escudo redondo de madeira com borda de ferro, preso ao antebraço.',
    price: 5,
    slots: 1,
    defense: 1,
    penalty: 1,
  },
  {
    id: 'escudo-pesado',
    category: 'escudo',
    name: 'escudo pesado',
    article: 'o',
    description: 'Um escudo alto de madeira e metal. Cobre quase o corpo inteiro.',
    price: 15,
    slots: 2,
    defense: 2,
    penalty: 2,
  },
];
