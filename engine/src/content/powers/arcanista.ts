import type { Power } from '../../powers/types';

/** Poderes do arcanista: magias novas, proteção e reserva de mana. */
export const PODERES_ARCANISTA: Power[] = [
  {
    id: 'raio-arcano',
    name: 'Raio Arcano',
    source: 'arcanista',
    description:
      'Magia: 2d6 de fogo, frio ou eletricidade (1 PM), com teste de Misticismo. O elemento ' +
      'pode ser trocado durante o combate.',
    effects: [{ type: 'spell', spellId: 'raio-arcano' }],
  },
  {
    id: 'seta-infalivel',
    name: 'Seta Infalível',
    source: 'arcanista',
    description: 'Magia: uma seta de energia pura que nunca erra o alvo. 2d4 de essência (1 PM).',
    effects: [{ type: 'spell', spellId: 'seta-infalivel' }],
  },
  {
    id: 'explosao-arcana',
    name: 'Explosão Arcana',
    source: 'arcanista',
    description:
      'Magia: uma esfera de fogo atinge todos os inimigos. 2d6 de fogo em cada um, com um ' +
      'teste de ataque por alvo (3 PM).',
    requires: { level: 3 },
    effects: [{ type: 'spell', spellId: 'explosao-arcana' }],
  },
  {
    id: 'armadura-arcana',
    name: 'Armadura Arcana',
    source: 'arcanista',
    description:
      'Uma película de força envolve você: +4 na Defesa até o fim do combate (1 PM, turno inteiro).',
    action: { kind: 'ward', cost: 1, defense: 4 },
    actionLabel: 'Conjurar armadura arcana',
  },
  {
    id: 'foco-arcano',
    name: 'Foco Arcano',
    source: 'arcanista',
    description:
      'Um cristal, um anel ou um cajado que concentra a sua vontade. +2 no ataque das magias.',
    effects: [{ type: 'spellAttack', amount: 2 }],
  },
  {
    id: 'reserva-mistica',
    name: 'Reserva Mística',
    source: 'arcanista',
    description: '+1 PM por nível.',
    effects: [{ type: 'maxMp', perLevel: 1 }],
  },
];
