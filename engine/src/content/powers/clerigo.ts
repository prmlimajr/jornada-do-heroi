import type { Power } from '../../powers/types';

/** Poderes do clérigo: fé que cura, protege e castiga. */
export const PODERES_CLERIGO: Power[] = [
  // Ganhos automáticos.
  {
    id: 'luz-sagrada',
    name: 'Luz Sagrada',
    source: 'clerigo',
    description:
      'Um raio de luz que queima o que é profano: 2d6 de dano de essência (1 PM). ' +
      'Testa Vontade com Sabedoria.',
    effects: [{ type: 'spell', spellId: 'luz-sagrada' }],
  },
  {
    id: 'cura-divina',
    name: 'Cura Divina',
    source: 'clerigo',
    description:
      'Uma prece curta fecha as feridas: gaste 2 PM e o turno para recuperar 2d8 PV + o seu nível.',
    action: { kind: 'heal', cost: 2, dice: '2d8', perLevel: 1 },
    actionLabel: 'Rezar por cura',
  },
  {
    id: 'fe-inabalavel',
    name: 'Fé Inabalável',
    source: 'clerigo',
    description: 'Sua fé virou armadura: +1 na Defesa e +1 no ataque das magias.',
    effects: [
      { type: 'defense', amount: 1 },
      { type: 'spellAttack', amount: 1 },
    ],
  },
  {
    id: 'graca-divina',
    name: 'Graça Divina',
    source: 'clerigo',
    description: 'Os deuses sustentam você: +1 PV por nível e +2 no dano das magias.',
    effects: [
      { type: 'maxHp', perLevel: 1 },
      { type: 'spellDamage', amount: 2 },
    ],
  },
  {
    id: 'avatar-da-fe',
    name: 'Avatar da Fé',
    source: 'clerigo',
    description:
      'Às vezes, quem olha para você vê outra coisa por trás: +2 na Defesa e +3 no dano das magias.',
    effects: [
      { type: 'defense', amount: 2 },
      { type: 'spellDamage', amount: 3 },
    ],
  },
  {
    id: 'santo-vivo',
    name: 'Santo Vivo',
    source: 'clerigo',
    description: 'Seu nome já é dito nas preces dos outros: +2 no ataque e +4 no dano das magias.',
    effects: [
      { type: 'spellAttack', amount: 2 },
      { type: 'spellDamage', amount: 4 },
    ],
  },
  // Escolhas.
  {
    id: 'arma-abencoada',
    name: 'Arma Abençoada',
    source: 'clerigo',
    description: 'Você benze a arma toda manhã: +1 no ataque e no dano corpo a corpo.',
    effects: [
      { type: 'attack', amount: 1, weapon: 'melee' },
      { type: 'damage', amount: 1, weapon: 'melee' },
    ],
  },
  {
    id: 'escudo-da-fe',
    name: 'Escudo da Fé',
    source: 'clerigo',
    description:
      'Uma aura dourada desvia os golpes: +4 na Defesa até o fim do combate (1 PM, turno inteiro).',
    action: { kind: 'ward', cost: 1, defense: 4 },
  },
  {
    id: 'chama-sagrada',
    name: 'Chama Sagrada',
    source: 'clerigo',
    description: 'Fogo que desce do céu sobre todos os inimigos: 2d6 de dano em área (2 PM).',
    requires: { level: 3 },
    effects: [{ type: 'spell', spellId: 'chama-sagrada' }],
  },
  {
    id: 'foco-sagrado',
    name: 'Foco Sagrado',
    source: 'clerigo',
    description: 'O símbolo sagrado na mão firme: +2 no ataque das magias.',
    requires: { level: 4 },
    effects: [{ type: 'spellAttack', amount: 2 }],
  },
  {
    id: 'vestes-sagradas',
    name: 'Vestes Sagradas',
    source: 'clerigo',
    description: 'Treino com a guarda do templo: você sabe usar armaduras pesadas.',
    requires: { level: 3 },
    effects: [{ type: 'proficiency', proficiency: 'pesada' }],
  },
  {
    id: 'cura-maior',
    name: 'Cura Maior',
    source: 'clerigo',
    description:
      'Uma prece longa e luminosa: gaste 4 PM e o turno para recuperar 4d8 PV + o seu nível.',
    requires: { level: 5, powers: ['cura-divina'] },
    action: { kind: 'heal', cost: 4, dice: '4d8', perLevel: 1 },
    actionLabel: 'Rezar por cura maior',
  },
  {
    id: 'mente-serena',
    name: 'Mente Serena',
    source: 'clerigo',
    description: 'Meditação diária: +1 PM por nível.',
    requires: { level: 4 },
    effects: [{ type: 'maxMp', perLevel: 1 }],
  },
  {
    id: 'oracao-de-batalha',
    name: 'Oração de Batalha',
    source: 'clerigo',
    description: 'Você reza enquanto luta: +1 no ataque e no dano com qualquer arma.',
    requires: { level: 6 },
    effects: [
      { type: 'attack', amount: 1 },
      { type: 'damage', amount: 1 },
    ],
  },
  {
    id: 'martelo-divino',
    name: 'Martelo Divino',
    source: 'clerigo',
    description: 'Um martelo de luz cai sobre o alvo: 4d8 de dano de impacto ou essência (3 PM).',
    requires: { level: 7 },
    effects: [{ type: 'spell', spellId: 'martelo-divino' }],
  },
  {
    id: 'protecao-divina',
    name: 'Proteção Divina',
    source: 'clerigo',
    description: 'Mãos invisíveis seguram os golpes: +2 na Defesa.',
    requires: { level: 9 },
    effects: [{ type: 'defense', amount: 2 }],
  },
  {
    id: 'escudo-da-fe-maior',
    name: 'Escudo da Fé Maior',
    source: 'clerigo',
    description:
      'A aura vira uma muralha: +8 na Defesa até o fim do combate (3 PM, turno inteiro).',
    requires: { level: 10, powers: ['escudo-da-fe'] },
    action: { kind: 'ward', cost: 3, defense: 8 },
  },
  {
    id: 'coluna-de-luz',
    name: 'Coluna de Luz',
    source: 'clerigo',
    description: 'Uma coluna de luz cai sobre os inimigos: 7d6 de dano em área (6 PM).',
    requires: { level: 11, powers: ['chama-sagrada'] },
    effects: [{ type: 'spell', spellId: 'coluna-de-luz' }],
  },
  {
    id: 'vigor-sagrado',
    name: 'Vigor Sagrado',
    source: 'clerigo',
    description: 'A fé enrijece o corpo: +2 PV por nível.',
    requires: { level: 12 },
    effects: [{ type: 'maxHp', perLevel: 2 }],
  },
  {
    id: 'julgamento',
    name: 'Julgamento',
    source: 'clerigo',
    description:
      'Você aponta, e os deuses decidem: 12d8 de dano de essência que acerta sempre (10 PM).',
    requires: { level: 16, powers: ['martelo-divino'] },
    effects: [{ type: 'spell', spellId: 'julgamento' }],
  },
];
