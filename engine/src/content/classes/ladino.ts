import type { CharacterClass } from '../../character/types';

export const ladino: CharacterClass = {
  id: 'ladino',
  name: 'Ladino',
  description:
    'Esperto, ágil e cheio de recursos. Abre fechaduras, desarma armadilhas e ' +
    'encontra o ponto fraco de qualquer inimigo antes que ele perceba o perigo.',
  keyAttribute: 'des',
  hp: { initial: 12, perLevel: 3 },
  proficiencies: ['simples', 'marcial', 'leve'],
  startingItems: [
    { itemId: 'espada-curta', equip: true },
    { itemId: 'arco-curto', equip: true },
    { itemId: 'couro-batido', equip: true },
    { itemId: 'adaga' },
    { itemId: 'pocao-de-cura' },
    { itemId: 'racao', qty: 2 },
  ],
  mpPerLevel: 4,
  skills: {
    fixed: ['ladinagem', 'reflexos'],
    choose: {
      count: 6,
      options: [
        'acrobacia',
        'atletismo',
        'conhecimento',
        'diplomacia',
        'enganacao',
        'furtividade',
        'iniciativa',
        'intimidacao',
        'intuicao',
        'luta',
        'oficio',
        'percepcao',
        'pontaria',
      ],
    },
  },
  features: [
    { level: 1, powerId: 'ataque-furtivo' },
    { level: 5, powerId: 'furtivo-veterano' },
    { level: 9, powerId: 'furtivo-mestre' },
    { level: 13, powerId: 'furtivo-letal' },
    { level: 17, powerId: 'furtivo-lendario' },
  ],
};
