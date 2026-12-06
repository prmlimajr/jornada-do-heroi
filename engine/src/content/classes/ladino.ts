import type { CharacterClass } from '../../character/types';

export const ladino: CharacterClass = {
  id: 'ladino',
  name: 'Ladino',
  description:
    'Esperto, ágil e cheio de recursos. Abre fechaduras, desarma armadilhas e ' +
    'encontra o ponto fraco de qualquer inimigo antes que ele perceba o perigo.',
  keyAttribute: 'des',
  hp: { initial: 12, perLevel: 3 },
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
      description: 'Causa +1d6 de dano contra inimigos desprevenidos ou distraídos.',
    },
  ],
};
