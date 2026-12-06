import { ATTRIBUTES, ATTRIBUTE_INFO, type Attributes } from './attributes';

/**
 * Compra de pontos: todo atributo começa em 0 e há 10 pontos para gastar.
 * Baixar um atributo para -1 devolve 1 ponto. Valores altos custam mais.
 */
export const POINT_BUY_BUDGET = 10;
export const POINT_BUY_MIN = -1;
export const POINT_BUY_MAX = 4;

const COST: Readonly<Record<number, number>> = { [-1]: -1, 0: 0, 1: 1, 2: 2, 3: 4, 4: 7 };

export function pointBuyCost(value: number): number {
  const cost = COST[value];
  if (cost === undefined) throw new RangeError(`Valor fora da compra de pontos: ${value}`);
  return cost;
}

export function pointBuySpent(attributes: Attributes): number {
  return ATTRIBUTES.reduce((sum, id) => sum + pointBuyCost(attributes[id]), 0);
}

export function pointBuyRemaining(attributes: Attributes): number {
  return POINT_BUY_BUDGET - pointBuySpent(attributes);
}

/** Pode subir/baixar este atributo em `delta` sem quebrar as regras? */
export function canAdjust(attributes: Attributes, id: keyof Attributes, delta: 1 | -1): boolean {
  const next = attributes[id] + delta;
  if (next < POINT_BUY_MIN || next > POINT_BUY_MAX) return false;
  return pointBuySpent({ ...attributes, [id]: next }) <= POINT_BUY_BUDGET;
}

export function validatePointBuy(attributes: Attributes): string[] {
  const errors: string[] = [];
  for (const id of ATTRIBUTES) {
    const v = attributes[id];
    if (!Number.isInteger(v) || v < POINT_BUY_MIN || v > POINT_BUY_MAX) {
      errors.push(
        `${ATTRIBUTE_INFO[id].name} deve ficar entre ${POINT_BUY_MIN} e ${POINT_BUY_MAX}.`,
      );
    }
  }
  if (errors.length > 0) return errors;
  const remaining = pointBuyRemaining(attributes);
  if (remaining < 0) errors.push(`Pontos gastos demais (${-remaining} acima do limite).`);
  if (remaining > 0) errors.push(`Ainda restam ${remaining} ponto(s) para distribuir.`);
  return errors;
}
