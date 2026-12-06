import { describe, expect, it } from 'vitest';
import { d20, parseDice, roll } from './dice';
import { Rng, createRngState } from './rng';

const rngFrom = (seed: number) => new Rng(createRngState(seed));

describe('parseDice', () => {
  it('entende as formas comuns', () => {
    expect(parseDice('d20')).toEqual([{ kind: 'dice', count: 1, sides: 20, sign: 1 }]);
    expect(parseDice('2d6+3')).toEqual([
      { kind: 'dice', count: 2, sides: 6, sign: 1 },
      { kind: 'flat', value: 3, sign: 1 },
    ]);
    expect(parseDice('1d8 - 1')).toEqual([
      { kind: 'dice', count: 1, sides: 8, sign: 1 },
      { kind: 'flat', value: 1, sign: -1 },
    ]);
    expect(parseDice('2D6+1d4+2')).toHaveLength(3);
    expect(parseDice('5')).toEqual([{ kind: 'flat', value: 5, sign: 1 }]);
  });

  it('rejeita expressões inválidas', () => {
    for (const bad of ['', 'abc', '2d', 'd', '2d6+', '2d6 3', '2x6', 'd20++1']) {
      expect(() => parseDice(bad), bad).toThrow();
    }
  });

  it('rejeita dados fora dos limites', () => {
    expect(() => parseDice('0d6')).toThrow(RangeError);
    expect(() => parseDice('1d1')).toThrow(RangeError);
    expect(() => parseDice('101d6')).toThrow(RangeError);
  });
});

describe('roll', () => {
  it('soma dados e modificador', () => {
    const r = roll('2d6+3', rngFrom(1));
    const dice = r.dice[0]!.results;
    expect(dice).toHaveLength(2);
    expect(r.modifier).toBe(3);
    expect(r.total).toBe(dice[0]! + dice[1]! + 3);
  });

  it('respeita os limites mínimo e máximo', () => {
    const rng = rngFrom(10);
    for (let i = 0; i < 1_000; i++) {
      const { total } = roll('2d6+3', rng);
      expect(total).toBeGreaterThanOrEqual(5);
      expect(total).toBeLessThanOrEqual(15);
    }
  });

  it('subtrai termos negativos', () => {
    const rng = rngFrom(3);
    for (let i = 0; i < 200; i++) {
      const { total } = roll('1d4-1d4', rng);
      expect(total).toBeGreaterThanOrEqual(-3);
      expect(total).toBeLessThanOrEqual(3);
    }
  });

  it('é determinístico para a mesma seed', () => {
    expect(roll('3d8+2', rngFrom(77))).toEqual(roll('3d8+2', rngFrom(77)));
  });
});

describe('d20', () => {
  it('fica entre 1 e 20', () => {
    const rng = rngFrom(4);
    for (let i = 0; i < 500; i++) {
      const v = d20(rng);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(20);
    }
  });
});
