import { options, question as makeQuestion, toQ } from './chem';
import type { Item, Q } from './chem';
import { rand, seeded } from './math';
import type { Config } from './types';

export interface Question {
  item: Item;
  /** identidad estable de la pregunta (spec + categoría + nivel + tipo) */
  key: string;
  q: Q;
  /** alternativas para los tipos 1 y 2; vacío para escribir el nombre */
  opts: Q[];
}

export const keyOfItem = (item: Item): string => JSON.stringify(item);

const SUB_NAMES = new Set(['metil', 'etil', 'n-propil', 'isopropil', 'sec-butil', 'isobutil', 'ter-butil', 'fluoro', 'cloro', 'bromo', 'yodo']);

/** Revisa que un ítem guardado (errores, respaldo) describa una molécula válida */
export function validItem(e: unknown): e is Item {
  if (!e || typeof e !== 'object') return false;
  const x = e as Partial<Item> & { spec?: Record<string, unknown> };
  if (![0, 1, 2, 3].includes(x.cat as number) || ![0, 1, 2].includes(x.lvl as number) || ![0, 1, 2].includes(x.kind as number)) return false;
  const s = x.spec as Partial<Item['spec']> | undefined;
  if (!s || typeof s !== 'object' || typeof s.ring !== 'boolean') return false;
  if (!Number.isInteger(s.n) || (s.n as number) < 3 || (s.n as number) > 8) return false;
  if (!Number.isInteger(s.db) || (s.db as number) < -1 || (s.db as number) >= (s.n as number)) return false;
  if (!Array.isArray(s.subs) || s.subs.length > 4) return false;
  const subsOk = s.subs.every((u: unknown) => {
    if (!Array.isArray(u) || u.length !== 2) return false;
    const [p, name] = u as [unknown, unknown];
    return typeof p === 'number' && Number.isInteger(p) && p >= 0 && p < (s.n as number) && typeof name === 'string' && SUB_NAMES.has(name);
  });
  if (!subsOk) return false;
  if (s.z !== undefined && typeof s.z !== 'boolean') return false;
  if (s.req !== undefined && typeof s.req !== 'boolean') return false;
  if (!s.ring && (s.db as number) >= (s.n as number) - 1) return false;
  if (x.substituents !== undefined && (!Array.isArray(x.substituents) || x.substituents.some(v => typeof v !== 'string' || !SUB_NAMES.has(v)))) return false;
  try {
    return !!toQ(s as Item['spec']);
  } catch {
    return false;
  }
}

/** Construye una pregunta a partir de un ítem guardado (p. ej. del repaso de errores) */
export function buildQuestion(item: Item): Question | null {
  const q = toQ(item.spec);
  if (!q) return null;
  const opts = item.kind === 0 ? [] : options(q, item.cat, item.lvl, item.substituents);
  return { item, key: keyOfItem(item), q, opts };
}

export interface GenOptions {
  /** con semilla: misma pregunta y mismas alternativas para todos */
  seed?: string;
  /** índice de la pregunta dentro de la partida (0 = primera) */
  n?: number;
  /** claves de preguntas recientes que conviene evitar */
  recent?: string[];
}

/** Genera una pregunta según la configuración; con semilla es determinista */
export function genQuestion(cfg: Config, opts: GenOptions = {}): Question {
  const seed = opts.seed ?? '';
  const n = opts.n ?? 0;
  const recent = opts.recent ?? [];
  const kinds = cfg.kinds.length ? cfg.kinds : [0];
  let fallback: Question | null = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const r = seed ? seeded(`${seed}:${n}:${attempt}:pick`) : Math.random;
    const cat = cfg.cat === 'all' ? rand(4, r) : Number(cfg.cat);
    const lvl = cfg.level === 'all' ? rand(3, r) : Number(cfg.level);
    const kind = kinds[rand(kinds.length, r)];
    const subSeed = seed ? `${seed}:${n}:${attempt}` : undefined;
    const { q, opts: allOpts } = makeQuestion(cat, lvl, subSeed, cfg.substituents);
    const item: Item = { spec: q.mol.spec, cat, lvl, kind, substituents: cfg.substituents };
    const key = keyOfItem(item);
    const question: Question = { item, key, q, opts: kind === 0 ? [] : allOpts };
    if (!recent.includes(key)) return question;
    fallback = question;
  }
  return fallback as Question;
}
