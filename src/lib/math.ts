export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/** Generador de números en [0, 1); Math.random salvo en el desafío del curso */
export type Rng = () => number;

/** Misma semilla, misma secuencia (FNV-1a + mulberry32) */
export function seeded(seed: string): Rng {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = (n: number, rng: Rng = Math.random): number => Math.floor(rng() * n);
export const pick = <T,>(arr: readonly T[], rng: Rng = Math.random): T => arr[rand(arr.length, rng)];
export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
