export const ATTRIBUTES = ['for', 'des', 'con', 'int', 'sab', 'car'] as const;
export type AttributeId = (typeof ATTRIBUTES)[number];

/** Atributos expressos diretamente como modificador (ex.: +2). */
export type Attributes = Record<AttributeId, number>;

export const ATTRIBUTE_INFO: Record<AttributeId, { name: string; abbr: string }> = {
  for: { name: 'Força', abbr: 'For' },
  des: { name: 'Destreza', abbr: 'Des' },
  con: { name: 'Constituição', abbr: 'Con' },
  int: { name: 'Inteligência', abbr: 'Int' },
  sab: { name: 'Sabedoria', abbr: 'Sab' },
  car: { name: 'Carisma', abbr: 'Car' },
};

export function emptyAttributes(): Attributes {
  return { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
}

export function addAttributes(base: Attributes, bonus: Partial<Attributes>): Attributes {
  const result = { ...base };
  for (const id of ATTRIBUTES) result[id] += bonus[id] ?? 0;
  return result;
}

export function isAttributeId(value: string): value is AttributeId {
  return (ATTRIBUTES as readonly string[]).includes(value);
}

/** "+2", "0", "-1". */
export function formatModifier(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}
