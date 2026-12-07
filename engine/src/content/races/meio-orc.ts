import type { Race } from '../../character/types';

export const meioOrc: Race = {
  id: 'meio-orc',
  name: 'Meio-orc',
  description:
    'Filhos de dois povos que raramente se entendem, aprenderam cedo a resolver as coisas ' +
    'na força. Por trás da cara fechada, muitos guardam uma lealdade que não se compra.',
  attributeBonus: { for: 2, con: 1, int: -1 },
  traits: [
    {
      id: 'sangue-orc',
      name: 'Sangue Orc',
      description: '+1 no dano corpo a corpo e +2 em Intimidação.',
      effects: [{ type: 'power', powerId: 'sangue-orc' }],
    },
    {
      id: 'couro-grosso',
      name: 'Couro Grosso',
      description: 'Recebe +2 PV no 1º nível.',
      effects: [{ type: 'maxHp', first: 2, perLevel: 0 }],
    },
  ],
};
