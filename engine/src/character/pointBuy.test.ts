import { describe, expect, it } from 'vitest';
import { emptyAttributes, type Attributes } from './attributes';
import {
  POINT_BUY_BUDGET,
  canAdjust,
  pointBuyCost,
  pointBuyRemaining,
  pointBuySpent,
  validatePointBuy,
} from './pointBuy';

const attrs = (values: Partial<Attributes>): Attributes => ({ ...emptyAttributes(), ...values });

describe('compra de pontos', () => {
  it('usa a tabela de custos', () => {
    expect([-1, 0, 1, 2, 3, 4].map(pointBuyCost)).toEqual([-1, 0, 1, 2, 4, 7]);
    expect(() => pointBuyCost(5)).toThrow(RangeError);
    expect(() => pointBuyCost(-2)).toThrow(RangeError);
  });

  it('soma o gasto e o restante', () => {
    const a = attrs({ for: 3, des: 2, con: 2, int: -1, sab: 1, car: 2 });
    expect(pointBuySpent(a)).toBe(10);
    expect(pointBuyRemaining(a)).toBe(0);
    expect(pointBuyRemaining(emptyAttributes())).toBe(POINT_BUY_BUDGET);
  });

  it('aceita uma distribuição que gasta exatamente o orçamento', () => {
    expect(validatePointBuy(attrs({ for: 4, con: 3, des: -1 }))).toEqual([]);
  });

  it('acusa pontos sobrando, pontos demais e valores fora do limite', () => {
    expect(validatePointBuy(emptyAttributes())[0]).toMatch(/restam 10/);
    expect(validatePointBuy(attrs({ for: 4, des: 4 }))[0]).toMatch(/demais/);
    expect(validatePointBuy(attrs({ for: 5 }))[0]).toMatch(/Força/);
    expect(validatePointBuy(attrs({ des: -2 }))[0]).toMatch(/Destreza/);
  });

  it('canAdjust respeita limites e orçamento', () => {
    expect(canAdjust(emptyAttributes(), 'for', 1)).toBe(true);
    expect(canAdjust(attrs({ for: 4 }), 'for', 1)).toBe(false);
    expect(canAdjust(attrs({ for: -1 }), 'for', -1)).toBe(false);
    // 7 + 2 = 9 gastos; subir Con de 2 para 3 custaria +2 → 11.
    expect(canAdjust(attrs({ for: 4, con: 2 }), 'con', 1)).toBe(false);
    expect(canAdjust(attrs({ for: 4, con: 2 }), 'des', 1)).toBe(true);
  });
});
