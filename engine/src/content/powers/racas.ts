import type { Power } from '../../powers/types';

/** Poderes que vêm com a raça (via traço). `source: 'raca'`: ninguém os escolhe ao subir de nível. */
export const PODERES_RACAS: Power[] = [
  {
    id: 'sangue-orc',
    name: 'Sangue Orc',
    source: 'raca',
    description: '+1 no dano corpo a corpo e +2 em Intimidação.',
    effects: [
      { type: 'damage', amount: 1, weapon: 'melee' },
      { type: 'skill', skill: 'intimidacao', amount: 2 },
    ],
  },
  {
    id: 'pequeno-e-esquivo',
    name: 'Pequeno e Esquivo',
    source: 'raca',
    description: '+1 na Defesa e +2 em Furtividade.',
    effects: [
      { type: 'defense', amount: 1 },
      { type: 'skill', skill: 'furtividade', amount: 2 },
    ],
  },
  {
    id: 'sorte-de-pequenino',
    name: 'Sorte de Pequenino',
    source: 'raca',
    description: '+2 em Reflexos e Vontade.',
    effects: [
      { type: 'skill', skill: 'reflexos', amount: 2 },
      { type: 'skill', skill: 'vontade', amount: 2 },
    ],
  },
];
