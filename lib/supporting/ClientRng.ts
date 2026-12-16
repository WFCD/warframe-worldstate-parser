/**
 * The client's 64-bit RNG, replicated from the C++ bindings (SetSeed /
 * randomInt / SeededShuffleTable).
 *
 * Reverse-engineered by Tong317 (https://github.com/1499501762).
 *
 *   seed: state = seed
 *   step: state = (state * 0x5851F42D4C957F2D + 0x14057B7EF767814F) mod 2^64
 *   int(lo, hi): lo + (((state >> 32) & 0x3FFFFFFF) % (hi - lo + 1))
 */

const MASK_64 = (1n << 64n) - 1n;
const SEED_MULTIPLIER = 0x5851f42d4c957f2dn;
const SEED_INCREMENT = 0x14057b7ef767814fn;
const HIGH_MASK = 0x3fffffffn;

/**
 * 1074038400, the client's fixed offset when deriving RNG seeds from a
 * timestamp (2004-01-14, day 12431).
 */
export const BASE = 0x40048680n;

export class SRng {
  private state: bigint;

  constructor(seed: bigint) {
    this.state = seed & MASK_64;
  }

  int(min: number, max: number): number {
    const diff = max - min;
    if (diff === 0) return min;
    this.state = (SEED_MULTIPLIER * this.state + SEED_INCREMENT) & MASK_64;
    const high = Number((this.state >> 32n) & HIGH_MASK);
    return min + (high % (diff + 1));
  }
}

/**
 * In-place Fisher-Yates shuffle used by the client (`SeededShuffleTable`).
 */
export function shuffle<T>(values: T[], rng: SRng): T[] {
  for (let size = values.length; size >= 2; size -= 1) {
    const index = rng.int(1, size) - 1;
    const last = size - 1;
    const swap = values[index];
    values[index] = values[last];
    values[last] = swap;
  }
  return values;
}
