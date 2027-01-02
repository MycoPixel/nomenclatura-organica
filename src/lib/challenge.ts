import { sanitizeConfig } from './config';
import type { Config } from './types';

export interface Challenge {
  seed: string;
  cfg: Config;
}

/** Lee los parámetros de un enlace de desafío (?reto=XXXX&c=&l=&k=) */
export function parseChallenge(search: string): Challenge | null {
  const p = new URLSearchParams(search);
  const seed = (p.get('reto') ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
  if (!seed) return null;
  const c = p.get('c');
  const l = p.get('l');
  const k = p.get('k');
  const sub = p.get('s');
  const substituents = sub ? sub.split(',') : undefined;
  const kinds = k ? k.split(/[-,]/).map(Number).filter(v => [0, 1, 2].includes(v)) : [];
  const cfg = sanitizeConfig({
    cat: c ?? '0',
    level: l ?? '0',
    mode: 'classic',
    kinds: kinds.length ? kinds : [0],
    skeletal: false,
    substituents
  });
  return { seed, cfg };
}

export const makeSeed = (): string => Math.random().toString(36).slice(2, 8).toUpperCase();

/** Enlace con 10 preguntas fijas para compartir con un curso */
export function challengeLink(base: string, cfg: Config, seed: string): string {
  return `${base}?reto=${encodeURIComponent(seed)}&c=${cfg.cat}&l=${cfg.level}&k=${cfg.kinds.join('-')}&s=${cfg.substituents.join(',')}`;
}
