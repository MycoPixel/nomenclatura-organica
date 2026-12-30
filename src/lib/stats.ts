import type { Mode } from './types';

export type KindKey = 'write' | 'name' | 'structure';
export const KIND_KEYS: KindKey[] = ['write', 'name', 'structure'];
export const kindKey = (k: number): KindKey => KIND_KEYS[k] ?? 'write';

export const CAT_KEYS = ['0', '1', '2', '3'] as const;
export const LEVEL_KEYS = ['0', '1', '2'] as const;
export type CatKey = (typeof CAT_KEYS)[number];
export type LevelKey = (typeof LEVEL_KEYS)[number];

/** Contadores de todo lo jugado; de aquí salen los logros */
export interface Stats {
  games: number;
  answered: number;
  correct: number;
  wrong: number;
  bestStreak: number;
  byCat: Record<CatKey, number>;
  byLevel: Record<LevelKey, number>;
  byKind: Record<KindKey, number>;
  noHintCorrect: number;
  fastCorrect: number;
  stereoCorrect: number;
  stereoNoHint: number;
  reviewFixed: number;
  perfectGames: number;
  perfectNoHintGames: number;
  bestScoreGame: number;
  bestTimeCorrect: number;
  bestSurvivalCorrect: number;
  guideOpened: boolean;
  exported: number;
  night: boolean;
}

export function emptyStats(): Stats {
  return {
    games: 0,
    answered: 0,
    correct: 0,
    wrong: 0,
    bestStreak: 0,
    byCat: { '0': 0, '1': 0, '2': 0, '3': 0 },
    byLevel: { '0': 0, '1': 0, '2': 0 },
    byKind: { write: 0, name: 0, structure: 0 },
    noHintCorrect: 0,
    fastCorrect: 0,
    stereoCorrect: 0,
    stereoNoHint: 0,
    reviewFixed: 0,
    perfectGames: 0,
    perfectNoHintGames: 0,
    bestScoreGame: 0,
    bestTimeCorrect: 0,
    bestSurvivalCorrect: 0,
    guideOpened: false,
    exported: 0,
    night: false
  };
}

const num = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), 1e9) : 0;

function rec<K extends string>(raw: unknown, keys: readonly K[]): Record<K, number> {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(keys.map(k => [k, num(o[k])])) as Record<K, number>;
}

/** Acepta cualquier valor (localStorage, archivo importado) y devuelve estadísticas válidas */
export function sanitizeStats(raw: unknown): Stats {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    games: num(r.games),
    answered: num(r.answered),
    correct: num(r.correct),
    wrong: num(r.wrong),
    bestStreak: num(r.bestStreak),
    byCat: rec(r.byCat, CAT_KEYS),
    byLevel: rec(r.byLevel, LEVEL_KEYS),
    byKind: rec(r.byKind, KIND_KEYS),
    noHintCorrect: num(r.noHintCorrect),
    fastCorrect: num(r.fastCorrect),
    stereoCorrect: num(r.stereoCorrect),
    stereoNoHint: num(r.stereoNoHint),
    reviewFixed: num(r.reviewFixed),
    perfectGames: num(r.perfectGames),
    perfectNoHintGames: num(r.perfectNoHintGames),
    bestScoreGame: num(r.bestScoreGame),
    bestTimeCorrect: num(r.bestTimeCorrect),
    bestSurvivalCorrect: num(r.bestSurvivalCorrect),
    guideOpened: r.guideOpened === true,
    exported: num(r.exported),
    night: r.night === true
  };
}

export interface AnswerEvent {
  cat: number;
  lvl: number;
  kind: number;
  /** la pregunta pide geometría cis/trans o E/Z */
  stereo: boolean;
  full: boolean;
  elapsed: number;
  /** pistas usadas en esta pregunta */
  hints: number;
  review: boolean;
  /** racha de aciertos después de responder */
  streak: number;
  /** hora local, 0 a 23 */
  hour: number;
}

export function recordAnswer(s: Stats, e: AnswerEvent): Stats {
  const n: Stats = {
    ...s,
    byCat: { ...s.byCat },
    byLevel: { ...s.byLevel },
    byKind: { ...s.byKind }
  };
  n.answered++;
  n.bestStreak = Math.max(n.bestStreak, e.streak);
  if (e.hour >= 0 && e.hour < 5) n.night = true;
  if (!e.full) {
    n.wrong++;
    return n;
  }
  n.correct++;
  n.byCat[String(e.cat) as CatKey]++;
  n.byLevel[String(e.lvl) as LevelKey]++;
  n.byKind[kindKey(e.kind)]++;
  if (e.hints === 0) n.noHintCorrect++;
  if (e.elapsed < 5) n.fastCorrect++;
  if (e.stereo) {
    n.stereoCorrect++;
    if (e.hints === 0) n.stereoNoHint++;
  }
  if (e.review) n.reviewFixed++;
  return n;
}

export interface GameEvent {
  mode: Mode;
  review: boolean;
  correct: number;
  answered: number;
  total: number;
  score: number;
  /** pistas usadas en toda la partida */
  hints: number;
}

export function recordGame(s: Stats, e: GameEvent): Stats {
  const n: Stats = { ...s, games: s.games + 1 };
  if (e.review) return n;
  if (e.mode === 'practice') return n;
  n.bestScoreGame = Math.max(n.bestScoreGame, e.score);
  if (e.mode === 'time') n.bestTimeCorrect = Math.max(n.bestTimeCorrect, e.correct);
  if (e.mode === 'survival') n.bestSurvivalCorrect = Math.max(n.bestSurvivalCorrect, e.correct);
  if (e.mode === 'classic' && e.answered === e.total && e.correct === e.total) {
    n.perfectGames++;
    if (e.hints === 0) n.perfectNoHintGames++;
  }
  return n;
}

export const recordExport = (s: Stats): Stats => ({ ...s, exported: s.exported + 1 });
export const recordGuide = (s: Stats): Stats => (s.guideOpened ? s : { ...s, guideOpened: true });

const mx = Math.max;
function mergeRec<K extends string>(a: Record<K, number>, b: Record<K, number>): Record<K, number> {
  return Object.fromEntries((Object.keys(a) as K[]).map(k => [k, mx(a[k], b[k] ?? 0)])) as Record<K, number>;
}

/** Une dos historiales conservando el mayor valor de cada contador (evita contar dos veces lo mismo) */
export function mergeStats(a: Stats, b: Stats): Stats {
  return {
    games: mx(a.games, b.games),
    answered: mx(a.answered, b.answered),
    correct: mx(a.correct, b.correct),
    wrong: mx(a.wrong, b.wrong),
    bestStreak: mx(a.bestStreak, b.bestStreak),
    byCat: mergeRec(a.byCat, b.byCat),
    byLevel: mergeRec(a.byLevel, b.byLevel),
    byKind: mergeRec(a.byKind, b.byKind),
    noHintCorrect: mx(a.noHintCorrect, b.noHintCorrect),
    fastCorrect: mx(a.fastCorrect, b.fastCorrect),
    stereoCorrect: mx(a.stereoCorrect, b.stereoCorrect),
    stereoNoHint: mx(a.stereoNoHint, b.stereoNoHint),
    reviewFixed: mx(a.reviewFixed, b.reviewFixed),
    perfectGames: mx(a.perfectGames, b.perfectGames),
    perfectNoHintGames: mx(a.perfectNoHintGames, b.perfectNoHintGames),
    bestScoreGame: mx(a.bestScoreGame, b.bestScoreGame),
    bestTimeCorrect: mx(a.bestTimeCorrect, b.bestTimeCorrect),
    bestSurvivalCorrect: mx(a.bestSurvivalCorrect, b.bestSurvivalCorrect),
    guideOpened: a.guideOpened || b.guideOpened,
    exported: mx(a.exported, b.exported),
    night: a.night || b.night
  };
}
