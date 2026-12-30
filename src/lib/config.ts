import type { CatId, Config, LevelId, Mode } from './types';

export const MODE_VALUES: Mode[] = ['practice', 'classic', 'time', 'survival'];
export const CAT_VALUES: CatId[] = ['all', '0', '1', '2', '3'];
export const LEVEL_VALUES: LevelId[] = ['all', '0', '1', '2'];

export const DEFAULT_CONFIG: Config = { cat: 'all', level: 'all', mode: 'classic', kinds: [0, 1, 2], skeletal: false };

/** Acepta cualquier valor guardado (o en una URL) y devuelve una configuración válida */
export function sanitizeConfig(raw: unknown): Config {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Config>;
  const cat = CAT_VALUES.includes(r.cat as CatId) ? (r.cat as CatId) : 'all';
  const level = LEVEL_VALUES.includes(r.level as LevelId) ? (r.level as LevelId) : 'all';
  const mode = MODE_VALUES.includes(r.mode as Mode) ? (r.mode as Mode) : 'classic';
  const rawKinds = Array.isArray(r.kinds)
    ? r.kinds.filter((k): k is number => typeof k === 'number' && Number.isInteger(k) && [0, 1, 2].includes(k))
    : [];
  const kinds = rawKinds.length ? [...new Set(rawKinds)].sort() : [0, 1, 2];
  return { cat, level, mode, kinds, skeletal: r.skeletal === true };
}
