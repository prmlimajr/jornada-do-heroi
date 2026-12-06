import type { Race } from '../../character/types';

export const elfo: Race = {
  id: 'elfo',
  name: 'Elfo',
  description:
    'Esguios e longevos, carregam memórias de reinos que os outros povos esqueceram. ' +
    'A magia corre em seu sangue como seiva em uma árvore antiga.',
  attributeBonus: { int: 2, des: 1, con: -1 },
  traits: [
    {
      id: 'sangue-magico',
      name: 'Sangue Mágico',
      description: 'Recebe +1 PM por nível.',
      effects: [{ type: 'maxMp', perLevel: 1 }],
    },
  ],
};
