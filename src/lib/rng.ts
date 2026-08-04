/** Deterministic PRNG (mulberry32) — the universe must be stable across reloads. */

export type Rng = () => number;

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  const item = arr[Math.floor(rng() * arr.length)];
  if (item === undefined) throw new Error("pick from empty array");
  return item;
}

export function range(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

/** Approximate gaussian via central limit. */
export function gauss(rng: Rng, mean = 0, sd = 1): number {
  const s = rng() + rng() + rng() + rng() - 2;
  return mean + s * sd * 0.7071;
}
