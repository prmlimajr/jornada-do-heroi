import type { Race } from '../../character/types';

export const anao: Race = {
  id: 'anao',
  name: 'Anão',
  description:
    'Gente baixa, larga e teimosa, forjada nas profundezas das montanhas. ' +
    'Desconfiam de pressa e de promessas, mas nunca abandonam um companheiro.',
  attributeBonus: { con: 2, sab: 1, des: -1 },
  traits: [
    {
      id: 'duro-como-pedra',
      name: 'Duro como Pedra',
      description: 'Recebe +3 PV no 1º nível e +1 PV por nível seguinte.',
      effects: [{ type: 'maxHp', first: 3, perLevel: 1 }],
    },
  ],
};
