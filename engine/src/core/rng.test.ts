import { describe, expect, it } from 'vitest';
import { Rng, createRngState } from './rng';

describe('Rng', () => {
  it('é determinístico para a mesma seed', () => {
    const a = new Rng(createRngState(42));
    const b = new Rng(createRngState(42));
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('gera sequências diferentes para seeds diferentes', () => {
    const a = new Rng(createRngState(1));
    const b = new Rng(createRngState(2));
    expect(a.next()).not.toEqual(b.next());
  });

  it('aceita seed textual de forma estável', () => {
    expect(createRngState('heroi')).toEqual(createRngState('heroi'));
    expect(createRngState('heroi')).not.toEqual(createRngState('vilão'));
  });

  it('retoma a sequência a partir do estado serializado', () => {
    const original = new Rng(createRngState(7));
    original.next();
    original.next();
    const saved = JSON.parse(JSON.stringify(original.state));
    const restored = new Rng(saved);
    expect(restored.next()).toEqual(original.next());
  });

  it('next() fica em [0, 1)', () => {
    const rng = new Rng(createRngState(123));
    for (let i = 0; i < 10_000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int() cobre todo o intervalo, inclusive as pontas', () => {
    const rng = new Rng(createRngState(99));
    const seen = new Set<number>();
    for (let i = 0; i < 2_000; i++) {
      const v = rng.int(1, 20);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(20);
      seen.add(v);
    }
    expect(seen.size).toBe(20);
  });

  it('int() tem distribuição aproximadamente uniforme', () => {
    const rng = new Rng(createRngState(2024));
    const counts = new Array<number>(6).fill(0);
    const n = 60_000;
    for (let i = 0; i < n; i++) counts[rng.int(0, 5)]!++;
    for (const c of counts) expect(Math.abs(c - n / 6)).toBeLessThan(n * 0.01);
  });

  it('int() rejeita intervalos inválidos', () => {
    const rng = new Rng(createRngState(1));
    expect(() => rng.int(5, 1)).toThrow(RangeError);
    expect(() => rng.int(1.5, 3)).toThrow(RangeError);
  });

  it('pick() escolhe da lista e rejeita lista vazia', () => {
    const rng = new Rng(createRngState(5));
    const items = ['a', 'b', 'c'] as const;
    for (let i = 0; i < 50; i++) expect(items).toContain(rng.pick(items));
    expect(() => rng.pick([])).toThrow(RangeError);
  });
});
