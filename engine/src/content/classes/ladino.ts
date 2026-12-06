import type { CharacterClass } from '../../character/types';

export const ladino: CharacterClass = {
  id: 'ladino',
  name: 'Ladino',
  description:
    'Esperto, ágil e cheio de recursos. Abre fechaduras, desarma armadilhas e ' +
    'encontra o ponto fraco de qualquer inimigo antes que ele perceba o perigo.',
  keyAttribute: 'des',
  hp: { initial: 12, perLevel: 3 },
  startingArmor: { name: 'couro batido', defense: 3 },
  startingWeapons: { melee: 'espada-curta', ranged: 'arco-curto' },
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
