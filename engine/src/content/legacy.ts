/**
 * Loja de legado: o que os pontos de legado compram entre jornadas.
 * Melhoria nova: acrescente aqui; `costs` tem um preço por nível da melhoria.
 */
export type LegacyKind = 'raca' | 'classe' | 'dificuldade' | 'inicio' | 'heranca';

export interface LegacyUpgrade {
  id: string;
  name: string;
  description: string;
  kind: LegacyKind;
  /** Preço de cada nível da melhoria, em ordem. */
  costs: number[];
  /** Raça, classe ou dificuldade que a compra libera. */
  unlocks?: string;
  /** Bônus por nível comprado, no começo de cada jornada. */
  perTier?: { gold?: number; potions?: number };
}

export const LEGACY_UPGRADES: readonly LegacyUpgrade[] = [
  {
    id: 'raca-meio-orc',
    name: 'Raça: Meio-orc',
    description: 'Libera o meio-orc na criação: forte, duro e assustador.',
    kind: 'raca',
    costs: [25],
    unlocks: 'meio-orc',
  },
  {
    id: 'raca-pequenino',
    name: 'Raça: Pequenino',
    description: 'Libera o pequenino na criação: ágil, esquivo e sortudo.',
    kind: 'raca',
    costs: [25],
    unlocks: 'pequenino',
  },
  {
    id: 'classe-clerigo',
    name: 'Classe: Clérigo',
    description: 'Libera o clérigo: cura a si mesmo, protege-se com preces e castiga com luz.',
    kind: 'classe',
    costs: [40],
    unlocks: 'clerigo',
  },
  {
    id: 'dificuldade-lendario',
    name: 'Dificuldade Lendária',
    description: 'Libera o modo Lendário: inimigos muito mais duros e o dobro de legado.',
    kind: 'dificuldade',
    costs: [30],
    unlocks: 'lendario',
  },
  {
    id: 'bolsa-de-familia',
    name: 'Bolsa de Família',
    description: 'Cada novo herói sai de casa com +25 peças de ouro por nível desta melhoria.',
    kind: 'inicio',
    costs: [10, 20, 40],
    perTier: { gold: 25 },
  },
  {
    id: 'pocoes-da-avo',
    name: 'Poções da Avó',
    description: 'Cada novo herói leva +1 poção de cura por nível desta melhoria.',
    kind: 'inicio',
    costs: [15, 30],
    perTier: { potions: 1 },
  },
  {
    id: 'cofre-da-familia',
    name: 'Cofre da Família',
    description:
      'Todo herói que se vai deixa o melhor item mágico no cofre da família. Com o cofre ' +
      'aberto, o novo herói pode levar um deles na criação.',
    kind: 'heranca',
    costs: [20],
  },
];

export function getLegacyUpgrade(id: string): LegacyUpgrade | undefined {
  return LEGACY_UPGRADES.find((u) => u.id === id);
}
