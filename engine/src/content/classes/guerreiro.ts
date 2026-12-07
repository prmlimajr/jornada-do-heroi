import type { CharacterClass } from '../../character/types';

export const guerreiro: CharacterClass = {
  id: 'guerreiro',
  name: 'Guerreiro',
  description:
    'Mestre das armas e das armaduras. Enquanto outros hesitam, o guerreiro já está ' +
    'na linha de frente, aguentando o golpe que derrubaria qualquer um.',
  keyAttribute: 'for',
  hp: { initial: 20, perLevel: 5 },
  proficiencies: ['simples', 'marcial', 'leve', 'pesada', 'escudo'],
  startingItems: [
    { itemId: 'espada-longa', equip: true },
    { itemId: 'azagaia', equip: true },
    { itemId: 'camisao-de-cota', equip: true },
    { itemId: 'pocao-de-cura' },
    { itemId: 'racao', qty: 2 },
  ],
  mpPerLevel: 3,
  skills: {
    fixed: ['luta', 'fortitude'],
    choose: {
      count: 2,
      options: [
        'acrobacia',
        'atletismo',
        'iniciativa',
        'intimidacao',
        'oficio',
        'percepcao',
        'pontaria',
        'reflexos',
        'sobrevivencia',
      ],
    },
  },
  features: [
    { level: 1, powerId: 'ataque-especial' },
    { level: 5, powerId: 'veterano' },
    { level: 10, powerId: 'mestre-de-armas' },
    { level: 15, powerId: 'campeao' },
    { level: 20, powerId: 'lenda-de-guerra' },
  ],
};
