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
    {
      level: 1,
      id: 'ataque-furtivo',
      name: 'Ataque Furtivo',
      description:
        '+1d6 de dano contra inimigos que ainda não agiram na rodada (mais lentos que você) ' +
        'ou que estão longe e não esperam o golpe.',
    },
  ],
};
