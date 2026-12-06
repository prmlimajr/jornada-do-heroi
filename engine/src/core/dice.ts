import type { Rng } from './rng';

/**
 * Rolagem de dados em notação d20: "d20", "2d6+3", "1d8-1", "2d6+1d4+2", "5".
 */

export interface DieRoll {
  /** Faces do dado (ex.: 6 para d6). */
  readonly sides: number;
  /** Resultados individuais. */
  readonly results: readonly number[];
  /** +1 ou -1, conforme o sinal do termo na expressão. */
  readonly sign: 1 | -1;
}

export interface RollResult {
  readonly expression: string;
  readonly total: number;
  readonly dice: readonly DieRoll[];
  /** Soma dos termos fixos (ex.: +3 em "2d6+3"). */
  readonly modifier: number;
}

type Term =
  | { kind: 'dice'; count: number; sides: number; sign: 1 | -1 }
  | { kind: 'flat'; value: number; sign: 1 | -1 };

const TERM = /^([+-]?)(?:(\d*)d(\d+)|(\d+))/i;
const MAX_DICE = 100;
const MAX_SIDES = 1000;

export function parseDice(expression: string): Term[] {
  // Espaço só é permitido ao redor de sinais: "2d6 3" não pode virar "2d63".
  if (/[\dd]\s+[\dd]/i.test(expression)) {
    throw new SyntaxError(`Expressão de dados inválida: "${expression}"`);
  }
  const input = expression.replace(/\s+/g, '');
  if (input === '') throw new SyntaxError('Expressão de dados vazia');

  const terms: Term[] = [];
  let rest = input;
  while (rest.length > 0) {
    const match = TERM.exec(rest);
    // Todo termo depois do primeiro precisa de sinal explícito.
    if (!match || (terms.length > 0 && match[1] === '')) {
      throw new SyntaxError(`Expressão de dados inválida: "${expression}"`);
    }
    const [whole, signText, countText, sidesText, flatText] = match;
    const sign = signText === '-' ? -1 : 1;
    if (sidesText !== undefined) {
      const count = countText === '' || countText === undefined ? 1 : Number(countText);
      const sides = Number(sidesText);
      if (count < 1 || count > MAX_DICE || sides < 2 || sides > MAX_SIDES) {
        throw new RangeError(`Dados fora do limite: "${whole}"`);
      }
      terms.push({ kind: 'dice', count, sides, sign });
    } else {
      terms.push({ kind: 'flat', value: Number(flatText), sign });
    }
    rest = rest.slice(whole.length);
  }
  return terms;
}

export function roll(expression: string, rng: Rng): RollResult {
  const dice: DieRoll[] = [];
  let modifier = 0;
  let total = 0;

  for (const term of parseDice(expression)) {
    if (term.kind === 'flat') {
      modifier += term.sign * term.value;
      total += term.sign * term.value;
      continue;
    }
    const results = Array.from({ length: term.count }, () => rng.int(1, term.sides));
    dice.push({ sides: term.sides, results, sign: term.sign });
    total += term.sign * results.reduce((a, b) => a + b, 0);
  }

  return { expression, total, dice, modifier };
}

/** Atalho para um d20 puro. */
export function d20(rng: Rng): number {
  return rng.int(1, 20);
}
