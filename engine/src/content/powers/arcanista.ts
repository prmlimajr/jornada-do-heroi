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
  // Ganhos automáticos: as magias ficam mais fortes com o nível.
  {
    id: 'potencia-arcana',
    name: 'Potência Arcana',
    source: 'arcanista',
    description: 'Suas magias ganham peso. +2 no dano de cada magia.',
    effects: [{ type: 'spellDamage', amount: 2 }],
  },
  {
    id: 'potencia-arcana-maior',
    name: 'Potência Arcana Maior',
    source: 'arcanista',
    description:
      'A magia responde antes de você terminar o gesto. +3 no dano e +1 no ataque das magias.',
    effects: [
      { type: 'spellDamage', amount: 3 },
      { type: 'spellAttack', amount: 1 },
    ],
  },
  {
    id: 'alta-magia',
    name: 'Alta Magia',
    source: 'arcanista',
    description: 'Poucos vivos sabem o que você sabe. +4 no dano e +1 no ataque das magias.',
    effects: [
      { type: 'spellDamage', amount: 4 },
      { type: 'spellAttack', amount: 1 },
    ],
  },
  {
    id: 'arquimago',
    name: 'Arquimago',
    source: 'arcanista',
    description: 'A própria trama da magia se curva a você. +5 no dano e +2 no ataque das magias.',
    effects: [
      { type: 'spellDamage', amount: 5 },
      { type: 'spellAttack', amount: 2 },
    ],
  },
  // Poderes para escolher nos níveis mais altos.
  {
    id: 'mente-afiada',
    name: 'Mente Afiada',
    source: 'arcanista',
    description: 'Livros, mapas e línguas mortas. +2 em Misticismo e Conhecimento.',
    requires: { level: 3 },
    effects: [
      { type: 'skill', skill: 'misticismo', amount: 2 },
      { type: 'skill', skill: 'conhecimento', amount: 2 },
    ],
  },
  {
    id: 'escudo-mistico',
    name: 'Escudo Místico',
    source: 'arcanista',
    description: 'Uma camada de força invisível sempre ao seu redor. +2 na Defesa.',
    requires: { level: 4 },
    effects: [{ type: 'defense', amount: 2 }],
  },
  {
    id: 'relampago',
    name: 'Relâmpago',
    source: 'arcanista',
    description: 'Magia: um raio que estala do seu dedo até o alvo. 5d6 de eletricidade (3 PM).',
    requires: { level: 5 },
    effects: [{ type: 'spell', spellId: 'relampago' }],
  },
  {
    id: 'regeneracao-mistica',
    name: 'Regeneração Mística',
    source: 'arcanista',
    description:
      'Você costura a própria carne com fios de magia. Gaste 3 PM e o turno para recuperar 2d8 PV + o seu nível.',
    requires: { level: 5 },
    action: { kind: 'heal', cost: 3, dice: '2d8', perLevel: 1 },
    actionLabel: 'Regenerar com magia',
  },
  {
    id: 'bola-de-fogo',
    name: 'Bola de Fogo',
    source: 'arcanista',
    description:
      'Magia: uma conta de fogo que explode no meio dos inimigos. 6d6 de fogo em cada um (6 PM).',
    requires: { level: 7, powers: ['explosao-arcana'] },
    effects: [{ type: 'spell', spellId: 'bola-de-fogo' }],
  },
  {
    id: 'armadura-arcana-maior',
    name: 'Armadura Arcana Maior',
    source: 'arcanista',
    description:
      'Sua película de força vira uma couraça: +8 na Defesa até o fim do combate (3 PM, turno inteiro).',
    requires: { level: 8, powers: ['armadura-arcana'] },
    action: { kind: 'ward', cost: 3, defense: 8 },
    actionLabel: 'Conjurar armadura arcana maior',
  },
  {
    id: 'lanca-de-gelo',
    name: 'Lança de Gelo',
    source: 'arcanista',
    description: 'Magia: uma estaca de gelo do tamanho de uma lança. 8d8 de frio (6 PM).',
    requires: { level: 9 },
    effects: [{ type: 'spell', spellId: 'lanca-de-gelo' }],
  },
  {
    id: 'foco-arcano-maior',
    name: 'Foco Arcano Maior',
    source: 'arcanista',
    description: '+2 no ataque das magias, somado ao Foco Arcano.',
    requires: { level: 9, powers: ['foco-arcano'] },
    effects: [{ type: 'spellAttack', amount: 2 }],
  },
  {
    id: 'reserva-mistica-maior',
    name: 'Reserva Mística Maior',
    source: 'arcanista',
    description: '+2 PM por nível, somado à Reserva Mística.',
    requires: { level: 10, powers: ['reserva-mistica'] },
    effects: [{ type: 'maxMp', perLevel: 2 }],
  },
  {
    id: 'raio-desintegrador',
    name: 'Raio Desintegrador',
    source: 'arcanista',
    description: 'Magia: um fio verde que apaga o que toca. 12d8 de essência (10 PM).',
    requires: { level: 13 },
    effects: [{ type: 'spell', spellId: 'raio-desintegrador' }],
  },
  {
    id: 'chuva-de-meteoros',
    name: 'Chuva de Meteoros',
    source: 'arcanista',
    description:
      'Magia: pedras em chamas caem do céu sobre todos os inimigos. 12d6 de fogo ou impacto em cada um (15 PM).',
    requires: { level: 17, powers: ['bola-de-fogo'] },
    effects: [{ type: 'spell', spellId: 'chuva-de-meteoros' }],
  },
];
