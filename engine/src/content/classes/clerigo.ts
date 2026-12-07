import type { CharacterClass } from '../../character/types';

export const clerigo: CharacterClass = {
  id: 'clerigo',
  name: 'Clérigo',
  description:
    'Servo de um deus, leva a fé para onde ela mais falta: o fundo das masmorras. ' +
    'Cura os próprios ferimentos, protege-se com preces e castiga o mal com luz.',
  keyAttribute: 'sab',
  hp: { initial: 16, perLevel: 4 },
  proficiencies: ['simples', 'leve', 'escudo'],
  startingItems: [
    { itemId: 'maca', equip: true },
    { itemId: 'azagaia', equip: true },
    { itemId: 'couro-batido', equip: true },
    { itemId: 'escudo-leve', equip: true },
    { itemId: 'pocao-de-cura' },
    { itemId: 'racao', qty: 2 },
  ],
  mpPerLevel: 5,
  skills: {
    fixed: ['cura', 'vontade'],
    choose: {
      count: 2,
      options: [
        'conhecimento',
        'diplomacia',
        'fortitude',
        'intuicao',
        'luta',
        'misticismo',
        'percepcao',
        'sobrevivencia',
      ],
    },
  },
  features: [
    { level: 1, powerId: 'luz-sagrada' },
    { level: 1, powerId: 'cura-divina' },
    { level: 5, powerId: 'fe-inabalavel' },
    { level: 10, powerId: 'graca-divina' },
    { level: 15, powerId: 'avatar-da-fe' },
    { level: 20, powerId: 'santo-vivo' },
  ],
};
