/**
 * Gerador pseudoaleatório determinístico (mulberry32).
 *
 * O estado é um único inteiro de 32 bits, guardado no GameState como `RngState`.
 * Fluxo típico dentro do engine:
 *   const rng = new Rng(state.rng);   // retoma de onde parou
 *   ...rng.int(1, 20)...
 *   return { ...state, rng: rng.state }; // grava o novo estado
 */

/** Estado serializável do RNG (JSON puro). */
export interface RngState {
  readonly s: number;
}

export class Rng {
  private s: number;

  constructor(state: RngState) {
    this.s = state.s >>> 0;
  }

  /** Estado atual, para gravar no GameState. */
  get state(): RngState {
    return { s: this.s };
  }

  /** Número em [0, 1). */
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Inteiro em [min, max], inclusive. */
  int(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`Intervalo inválido: [${min}, ${max}]`);
    }
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** Elemento aleatório de uma lista não vazia. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('Lista vazia');
    return items[this.int(0, items.length - 1)] as T;
  }
}

/** Cria o estado inicial a partir de uma seed numérica ou textual. */
export function createRngState(seed: number | string): RngState {
  return { s: typeof seed === 'number' ? seed >>> 0 : hashString(seed) };
}

/** Hash FNV-1a de 32 bits, para transformar seeds textuais em número. */
function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
