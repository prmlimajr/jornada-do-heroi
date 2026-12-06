/**
 * Tabelas de loot. Cada inimigo derrotado (com `treasure` diferente de "nenhum") rola uma vez
 * na tabela da sua faixa de ND; "dobro" rola duas vezes. Cenas podem rolar com o efeito
 * `rollLoot`.
 */

export interface LootEntry {
  /** Peso relativo dentro da tabela. */
  weight: number;
  /** Ouro em notação de dados. */
  gold?: string;
  items?: { itemId: string; qty?: number }[];
}

export interface LootTable {
  id: string;
  entries: LootEntry[];
}

export const LOOT_TABLES: readonly LootTable[] = [
  {
    id: 'nd-baixo',
    entries: [
      { weight: 40 },
      { weight: 30, gold: '1d6' },
      { weight: 15, gold: '2d6' },
      { weight: 8, items: [{ itemId: 'pocao-de-cura' }] },
      { weight: 4, items: [{ itemId: 'racao', qty: 2 }] },
      { weight: 3, items: [{ itemId: 'anel-de-cobre' }] },
    ],
  },
  {
    id: 'nd-1',
    entries: [
      { weight: 30 },
      { weight: 30, gold: '2d6' },
      { weight: 15, gold: '3d6' },
      { weight: 12, items: [{ itemId: 'pocao-de-cura' }] },
      { weight: 5, items: [{ itemId: 'tonico-arcano' }] },
      { weight: 4, items: [{ itemId: 'fragmento-runico' }] },
      { weight: 4, items: [{ itemId: 'colar-de-prata' }] },
    ],
  },
  {
    id: 'nd-2',
    entries: [
      { weight: 20 },
      { weight: 30, gold: '3d6' },
      { weight: 20, gold: '4d6' },
      { weight: 14, gold: '1d6', items: [{ itemId: 'pocao-de-cura' }] },
      { weight: 6, items: [{ itemId: 'tonico-arcano' }] },
      { weight: 5, items: [{ itemId: 'fragmento-runico', qty: 2 }] },
      { weight: 5, items: [{ itemId: 'calice-de-prata' }] },
    ],
  },
];

/** Tabela de cada faixa de ND: a primeira cujo `maxNd` cobre o ND do monstro. */
export const LOOT_BY_ND: readonly { maxNd: number; table: string }[] = [
  { maxNd: 0.5, table: 'nd-baixo' },
  { maxNd: 1, table: 'nd-1' },
  { maxNd: 2, table: 'nd-2' },
];

export function getLootTable(id: string): LootTable | undefined {
  return LOOT_TABLES.find((t) => t.id === id);
}

export function lootTableForNd(nd: number): LootTable | undefined {
  const band = LOOT_BY_ND.find((b) => nd <= b.maxNd) ?? LOOT_BY_ND.at(-1);
  return band ? getLootTable(band.table) : undefined;
}
