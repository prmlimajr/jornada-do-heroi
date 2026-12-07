import type { Race } from '../../character/types';

export const pequenino: Race = {
  id: 'pequenino',
  name: 'Pequenino',
  description:
    'Meia altura de um humano e o dobro da sorte. Gostam de comida farta, casas confortáveis ' +
    'e, contra todo o bom senso, de uma boa aventura de vez em quando.',
  attributeBonus: { des: 2, car: 1, for: -1 },
  traits: [
    {
      id: 'pequeno-e-esquivo',
      name: 'Pequeno e Esquivo',
      description: '+1 na Defesa e +2 em Furtividade: é difícil acertar o que mal se vê.',
      effects: [{ type: 'power', powerId: 'pequeno-e-esquivo' }],
    },
    {
      id: 'sorte-de-pequenino',
      name: 'Sorte de Pequenino',
      description: '+2 em Reflexos e Vontade.',
      effects: [{ type: 'power', powerId: 'sorte-de-pequenino' }],
    },
  ],
};
