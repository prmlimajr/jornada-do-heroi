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
  {
    id: 'nd-3',
    entries: [
      { weight: 15 },
      { weight: 30, gold: '5d6' },
      { weight: 20, gold: '2d6', items: [{ itemId: 'pocao-de-cura' }] },
      { weight: 10, items: [{ itemId: 'pocao-de-cura', qty: 2 }] },
      { weight: 8, items: [{ itemId: 'tonico-arcano' }] },
      { weight: 7, items: [{ itemId: 'calice-de-prata' }] },
      { weight: 5, items: [{ itemId: 'escudo-pesado' }] },
      { weight: 5, items: [{ itemId: 'machado-de-guerra' }] },
    ],
  },
  {
    id: 'nd-alto',
    entries: [
      { weight: 10 },
      { weight: 30, gold: '8d6' },
      { weight: 20, gold: '4d6', items: [{ itemId: 'pocao-de-cura', qty: 2 }] },
      { weight: 10, items: [{ itemId: 'tonico-arcano', qty: 2 }] },
      { weight: 10, items: [{ itemId: 'calice-de-prata' }, { itemId: 'colar-de-prata' }] },
      { weight: 10, items: [{ itemId: 'fragmento-runico', qty: 3 }] },
      { weight: 5, items: [{ itemId: 'brunea' }] },
      { weight: 5, items: [{ itemId: 'escudo-pesado' }] },
    ],
  },
  {
    id: 'nd-6',
    entries: [
      { weight: 10 },
      { weight: 30, gold: '6d10' },
      { weight: 20, gold: '3d10', items: [{ itemId: 'pocao-de-cura-maior' }] },
      { weight: 10, items: [{ itemId: 'tonico-arcano', qty: 2 }] },
      { weight: 10, items: [{ itemId: 'estatueta-de-jade' }] },
      { weight: 8, items: [{ itemId: 'fragmento-runico', qty: 4 }] },
      { weight: 6, items: [{ itemId: 'espada-longa-1' }] },
      { weight: 6, items: [{ itemId: 'couro-batido-1' }] },
    ],
  },
  {
    id: 'nd-9',
    entries: [
      { weight: 10 },
      { weight: 30, gold: '10d10' },
      { weight: 20, gold: '5d10', items: [{ itemId: 'pocao-de-cura-maior', qty: 2 }] },
      { weight: 10, items: [{ itemId: 'tonico-arcano-maior' }] },
      { weight: 10, items: [{ itemId: 'gema-rubra' }] },
      { weight: 8, items: [{ itemId: 'estatueta-de-jade', qty: 2 }] },
      { weight: 6, items: [{ itemId: 'cajado-arcano-1' }] },
      { weight: 6, items: [{ itemId: 'escudo-pesado-1' }] },
    ],
  },
  {
    id: 'nd-13',
    entries: [
      { weight: 10 },
      { weight: 30, gold: '15d10' },
      { weight: 20, gold: '8d10', items: [{ itemId: 'pocao-de-cura-superior' }] },
      { weight: 10, items: [{ itemId: 'tonico-arcano-maior', qty: 2 }] },
      { weight: 10, items: [{ itemId: 'gema-rubra', qty: 2 }] },
      { weight: 8, items: [{ itemId: 'coroa-antiga' }] },
      { weight: 6, items: [{ itemId: 'espada-curta-2' }] },
      { weight: 6, items: [{ itemId: 'brunea-2' }] },
    ],
  },
  {
    id: 'nd-17',
    entries: [
      { weight: 10 },
      { weight: 30, gold: '25d10' },
      { weight: 20, gold: '12d10', items: [{ itemId: 'pocao-de-cura-superior', qty: 2 }] },
      { weight: 10, items: [{ itemId: 'tonico-arcano-maior', qty: 3 }] },
      { weight: 10, items: [{ itemId: 'coroa-antiga' }, { itemId: 'gema-rubra' }] },
      { weight: 8, items: [{ itemId: 'gema-rubra', qty: 4 }] },
      { weight: 6, items: [{ itemId: 'cajado-arcano-3' }] },
      { weight: 6, items: [{ itemId: 'escudo-pesado-3' }] },
    ],
  },
];

/** Tabela de cada faixa de ND: a primeira cujo `maxNd` cobre o ND do monstro. */
export const LOOT_BY_ND: readonly { maxNd: number; table: string }[] = [
  { maxNd: 0.5, table: 'nd-baixo' },
  { maxNd: 1, table: 'nd-1' },
  { maxNd: 2, table: 'nd-2' },
  { maxNd: 3, table: 'nd-3' },
  { maxNd: 5, table: 'nd-alto' },
  { maxNd: 8, table: 'nd-6' },
  { maxNd: 12, table: 'nd-9' },
  { maxNd: 16, table: 'nd-13' },
  { maxNd: Infinity, table: 'nd-17' },
];

export function getLootTable(id: string): LootTable | undefined {
  return LOOT_TABLES.find((t) => t.id === id);
}

export function lootTableForNd(nd: number): LootTable | undefined {
  const band = LOOT_BY_ND.find((b) => nd <= b.maxNd) ?? LOOT_BY_ND.at(-1);
  return band ? getLootTable(band.table) : undefined;
}
