import { sanitizeAch } from './achievements';
import { keyOfItem, validItem } from './questions';
import { emptyStats, mergeStats, sanitizeStats } from './stats';
import type { Stats } from './stats';
import type { Mode } from './types';
import type { Item } from './chem';

export const APP_ID = 'nomenclatura-organica';
export const SNAPSHOT_VERSION = 2;
const MODE_IDS: Mode[] = ['classic', 'time', 'survival'];
const MAX_ERRS = 60;

/** Todo lo que se guarda en el dispositivo y se puede llevar a otro */
export interface LocalData {
  best: Record<string, number>;
  errs: Item[];
  stats: Stats;
  ach: Record<string, string>;
  achOn: boolean;
}

export interface Snapshot extends LocalData {
  app: string;
  v: number;
  exportedAt: string;
}

export interface ImportReport {
  records: number;
  errors: number;
  achievements: number;
}

export type ParseResult = { ok: true; snap: Snapshot } | { ok: false; error: string };

export function cleanBest(raw: unknown): Record<string, number> {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const m of MODE_IDS) {
    const v = o[m];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[m] = Math.min(Math.floor(v), 1e9);
  }
  return out;
}

export function cleanErrs(raw: unknown): Item[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, Item>();
  for (const e of raw) if (validItem(e)) map.set(keyOfItem(e), e);
  return [...map.values()].slice(-MAX_ERRS);
}

export function buildSnapshot(d: LocalData, now: Date = new Date()): Snapshot {
  return { app: APP_ID, v: SNAPSHOT_VERSION, exportedAt: now.toISOString(), ...d };
}

/** Convierte el formato v1 (contadores planos) al formato actual de estadísticas */
function legacyStats(raw: unknown): Stats {
  const base = emptyStats();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const n = (k: string): number => {
    const v = r[k];
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  };
  const ok = n('ok');
  base.answered = ok;
  base.correct = ok;
  base.bestStreak = n('max');
  base.byCat = { '0': n('c0'), '1': n('c1'), '2': n('c2'), '3': n('c3') };
  base.byLevel['2'] = n('adv');
  base.stereoCorrect = n('ez');
  base.reviewFixed = n('rep');
  return base;
}

/** Lee un respaldo (archivo o código pegado) y descarta todo lo que no sea válido */
export function parseSnapshot(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(String(text).trim());
  } catch {
    return { ok: false, error: 'El texto no es un código de progreso válido. Revisa que esté completo.' };
  }
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'El texto no es un código de progreso válido. Revisa que esté completo.' };
  }
  const r = raw as Record<string, unknown>;
  if (r.app !== APP_ID) return { ok: false, error: 'Este archivo no es un respaldo de Nomenclatura orgánica.' };
  if (typeof r.v !== 'number' || r.v > SNAPSHOT_VERSION || r.v < 1) {
    return { ok: false, error: 'El respaldo viene de una versión más nueva de la app. Actualiza la página e inténtalo de nuevo.' };
  }
  return {
    ok: true,
    snap: {
      app: APP_ID,
      v: SNAPSHOT_VERSION,
      exportedAt: typeof r.exportedAt === 'string' ? r.exportedAt : '',
      best: cleanBest(r.best),
      errs: cleanErrs(r.errs),
      stats: r.v >= 2 ? sanitizeStats(r.stats) : legacyStats(r.stats),
      ach: sanitizeAch(r.ach),
      achOn: r.achOn === true
    }
  };
}

/** Combina lo importado con lo que ya hay: conserva los mejores valores y no borra nada */
export function mergeData(local: LocalData, inc: LocalData): { data: LocalData; report: ImportReport } {
  const best: Record<string, number> = { ...local.best };
  let records = 0;
  for (const m of MODE_IDS) {
    const b = inc.best[m] ?? 0;
    if (b > (best[m] ?? 0)) {
      best[m] = b;
      records++;
    }
  }
  const localKeys = new Set(local.errs.map(keyOfItem));
  const merged = new Map<string, Item>();
  for (const e of [...local.errs, ...inc.errs]) merged.set(keyOfItem(e), e);
  const errs = [...merged.values()].slice(-MAX_ERRS);
  const errors = inc.errs.filter(e => !localKeys.has(keyOfItem(e))).length;
  const ach: Record<string, string> = { ...local.ach };
  let achievements = 0;
  for (const [id, date] of Object.entries(inc.ach)) {
    if (!ach[id]) achievements++;
    if (!ach[id] || Date.parse(date) < Date.parse(ach[id])) ach[id] = date;
  }
  return {
    data: { best, errs, stats: mergeStats(local.stats, inc.stats), ach, achOn: local.achOn || inc.achOn },
    report: { records, errors, achievements }
  };
}
