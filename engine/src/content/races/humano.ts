import type { Race } from '../../character/types';

export const humano: Race = {
  id: 'humano',
  name: 'Humano',
  description:
    'Os mais numerosos e inquietos dos povos. Vivem pouco, por isso vivem com pressa: ' +
    'erguem cidades, cruzam mares e se metem em toda aventura que aparece pela frente.',
  attributeBonus: {},
  freeAttributeBonus: { count: 3, amount: 1 },
  traits: [
    {
      id: 'versatil',
      name: 'Versátil',
      description: 'Aprende um pouco de tudo. Recebe uma perícia treinada extra, à sua escolha.',
      effects: [{ type: 'extraTrainedSkills', count: 1 }],
    },
  ],
};
