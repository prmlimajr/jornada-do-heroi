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
    {
      level: 1,
      id: 'ataque-especial',
      name: 'Ataque Especial',
      description:
        'Ao atacar, gaste 1 PM para receber +4 no teste de ataque ou na rolagem de dano.',
    },
  ],
};
