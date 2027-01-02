import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  DEFAULT_CONFIG,
  PLATINUM_ID,
  buildQuestion,
  buildSnapshot,
  challengeLink,
  cleanBest,
  cleanErrs,
  emptyStats,
  genQuestion,
  mergeData,
  mergeStats,
  newlyUnlocked,
  parseChallenge,
  parseSnapshot,
  progressOf,
  recordAnswer,
  recordExport,
  recordGame,
  recordGuide,
  sanitizeAch,
  sanitizeConfig,
  sanitizeStats,
  scoreOf,
  validItem
} from './index';
import type { Config, Item, LocalData, Stats } from './index';

const CFG: Config = { cat: '0', level: '0', mode: 'classic', kinds: [0], skeletal: false, substituents: ['metil', 'etil', 'n-propil', 'isopropil', 'sec-butil', 'isobutil', 'ter-butil', 'fluoro', 'cloro', 'bromo', 'yodo'] };
const sample = () => genQuestion(CFG, { seed: 'TEST' });
const sampleItem = (): Item => sample().item;

const event = (over: Partial<Parameters<typeof recordAnswer>[1]> = {}) => ({
  cat: 0,
  lvl: 0,
  kind: 0,
  stereo: false,
  full: true,
  elapsed: 10,
  hints: 0,
  review: false,
  streak: 1,
  hour: 12,
  ...over
});

describe('preguntas y desafíos', () => {
  it('la misma semilla da la misma pregunta y las mismas alternativas', () => {
    const a = genQuestion(CFG, { seed: 'ABC:1', n: 0 });
    const b = genQuestion(CFG, { seed: 'ABC:1', n: 0 });
    expect(a.key).toBe(b.key);
    expect(a.q.named.name).toBe(b.q.named.name);
    expect(a.q.mol.spec).toEqual(b.q.mol.spec);
  });

  it('las alternativas del tipo elegir nombre son cuatro y distintas', () => {
    const cfg: Config = { ...CFG, kinds: [1] };
    for (let i = 0; i < 40; i++) {
      const q = genQuestion(cfg, { seed: 'OPTS', n: i });
      expect(q.opts).toHaveLength(4);
      expect(new Set(q.opts.map(o => o.named.name)).size).toBe(4);
    }
  });

  it('respeta la selección de sustituyentes y la conserva al repasar', () => {
    const cfg: Config = { ...CFG, cat: '0', level: '2', substituents: ['ter-butil'] };
    const q = genQuestion(cfg, { seed: 'TERBUTIL' });
    expect(q.q.mol.spec.subs.every(([, sub]) => sub === 'ter-butil')).toBe(true);
    expect(buildQuestion(q.item)?.item.substituents).toEqual(['ter-butil']);
  });

  it('un ítem guardado se puede regenerar y los basura se rechazan', () => {
    const q = sample();
    const again = buildQuestion(q.item);
    expect(again?.q.named.name).toBe(q.q.named.name);
    expect(validItem(q.item)).toBe(true);
    expect(validItem({ ...q.item, spec: { ...q.item.spec, n: 99 } })).toBe(false);
    expect(validItem({ ...q.item, kind: 9 })).toBe(false);
    expect(validItem(null)).toBe(false);
  });

  it('el enlace de desafío va y vuelve, y acepta enlaces antiguos de un tipo', () => {
    const cfg: Config = { ...CFG, cat: '1', level: 'all', mode: 'classic', kinds: [0, 2], substituents: ['metil', 'ter-butil'] };
    const link = challengeLink('https://ejemplo.cl/app', cfg, 'ABC123');
    const parsed = parseChallenge(new URL(link).search);
    expect(parsed).not.toBeNull();
    expect(parsed!.seed).toBe('ABC123');
    expect(parsed!.cfg).toMatchObject({ cat: '1', level: 'all', kinds: [0, 2], mode: 'classic', substituents: ['metil', 'ter-butil'] });
    const old = parseChallenge('?reto=OLD1&c=2&l=1&k=1');
    expect(old).toMatchObject({ seed: 'OLD1', cfg: { cat: '2', level: '1', kinds: [1] } });
    expect(parseChallenge('?c=1')).toBeNull();
  });

  it('sanitizeConfig arregla valores inválidos', () => {
    expect(sanitizeConfig({ cat: 'x', level: 'all', mode: 'time', kinds: [] })).toEqual({
      cat: 'all', level: 'all', mode: 'time', kinds: [0, 1, 2], skeletal: false, substituents: DEFAULT_CONFIG.substituents
    });
    expect(sanitizeConfig(null)).toEqual(DEFAULT_CONFIG);
  });
});

describe('puntaje', () => {
  it('base, rapidez, racha y multiplicador de nivel', () => {
    const perfect = scoreOf({ level: 1, elapsed: 0, streak: 0, hints: 0, frac: 1 });
    expect(perfect).toEqual({ base: 100, speed: 50, streakB: 0, mult: 1, total: 150 });
    expect(scoreOf({ level: 3, elapsed: 10, streak: 2, hints: 1, frac: 1 })).toEqual({
      base: 70, speed: 20, streakB: 20, mult: 1.5, total: 165
    });
    expect(scoreOf({ level: 1, elapsed: Infinity, streak: 5, hints: 0, frac: 0 }).total).toBe(0);
  });
});

describe('estadísticas', () => {
  it('un acierto suma en cada contador que corresponde', () => {
    const s = recordAnswer(emptyStats(), event({ elapsed: 3, streak: 4, review: true, kind: 2, stereo: true }));
    expect(s).toMatchObject({
      answered: 1, correct: 1, wrong: 0, bestStreak: 4, noHintCorrect: 1, fastCorrect: 1, reviewFixed: 1, stereoCorrect: 1, stereoNoHint: 1
    });
    expect(s.byCat['0']).toBe(1);
    expect(s.byLevel['0']).toBe(1);
    expect(s.byKind.structure).toBe(1);
  });

  it('un error solo suma errores y la racha máxima no baja', () => {
    let s = recordAnswer(emptyStats(), event({ streak: 6 }));
    s = recordAnswer(s, event({ full: false, streak: 0 }));
    expect(s).toMatchObject({ answered: 2, correct: 1, wrong: 1, bestStreak: 6 });
  });

  it('cuenta la madrugada y no usa la pista como acierto limpio', () => {
    expect(recordAnswer(emptyStats(), event({ hour: 2 })).night).toBe(true);
    expect(recordAnswer(emptyStats(), event({ hour: 5 })).night).toBe(false);
    expect(recordAnswer(emptyStats(), event({ hints: 1 })).noHintCorrect).toBe(0);
    expect(recordAnswer(emptyStats(), event({ stereo: true, hints: 1 })).stereoNoHint).toBe(0);
  });

  it('partidas: perfecta, con y sin pistas, práctica y repasos', () => {
    const base = { mode: 'classic' as const, review: false, correct: 10, answered: 10, total: 10, score: 2100, hints: 0 };
    let s = recordGame(emptyStats(), base);
    s = recordGame(s, { ...base, hints: 2 });
    expect(s).toMatchObject({ games: 2, perfectGames: 2, perfectNoHintGames: 1, bestScoreGame: 2100 });
    const r = recordGame(emptyStats(), { ...base, review: true });
    expect(r).toMatchObject({ games: 1, perfectGames: 0, bestScoreGame: 0 });
    const p = recordGame(emptyStats(), { ...base, mode: 'practice', score: 9999 });
    expect(p).toMatchObject({ games: 1, perfectGames: 0, bestScoreGame: 0 });
    expect(recordGame(emptyStats(), { ...base, mode: 'time', correct: 17, answered: 20 }).bestTimeCorrect).toBe(17);
    expect(recordGame(emptyStats(), { ...base, mode: 'survival', correct: 16, answered: 19 }).bestSurvivalCorrect).toBe(16);
    expect(recordGuide(emptyStats()).guideOpened).toBe(true);
    expect(recordExport(emptyStats()).exported).toBe(1);
  });

  it('mergeStats conserva el mayor valor y no suma dos veces', () => {
    const a = { ...emptyStats(), correct: 40, bestStreak: 3, byCat: { ...emptyStats().byCat, '0': 9 } };
    const b = { ...emptyStats(), correct: 25, bestStreak: 9, byCat: { ...emptyStats().byCat, '1': 4 }, night: true };
    expect(mergeStats(a, b)).toMatchObject({ correct: 40, bestStreak: 9, night: true });
    expect(mergeStats(a, b).byCat).toMatchObject({ '0': 9, '1': 4 });
  });

  it('sanitizeStats descarta basura', () => {
    const s = sanitizeStats({ correct: -4, wrong: 'x', games: 3.9, byCat: { '0': 5, zzz: 1 }, guideOpened: 'sí' });
    expect(s).toMatchObject({ correct: 0, wrong: 0, games: 3, guideOpened: false });
    expect(s.byCat).toEqual({ '0': 5, '1': 0, '2': 0, '3': 0 });
    expect(sanitizeStats(null)).toEqual(emptyStats());
  });
});

describe('logros', () => {
  it('sin jugar no hay logros, y los ids no se repiten', () => {
    expect(newlyUnlocked(emptyStats(), {})).toEqual([]);
    expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('el primer acierto desbloquea «Primer nombre» y no se repite', () => {
    const s = recordAnswer(emptyStats(), event());
    expect(newlyUnlocked(s, {})).toEqual(['primer_nombre']);
    expect(newlyUnlocked(s, { primer_nombre: '2026-10-26T00:00:00.000Z' })).toEqual([]);
  });

  it('todos los logros se pueden alcanzar y el platino llega al final', () => {
    const maxed: Stats = {
      ...emptyStats(),
      games: 99,
      answered: 9999,
      correct: 9999,
      wrong: 99,
      bestStreak: 99,
      byCat: { '0': 999, '1': 999, '2': 999, '3': 999 },
      byLevel: { '0': 99, '1': 99, '2': 999 },
      byKind: { write: 999, name: 999, structure: 999 },
      noHintCorrect: 999,
      fastCorrect: 999,
      stereoCorrect: 999,
      stereoNoHint: 999,
      reviewFixed: 99,
      perfectGames: 9,
      perfectNoHintGames: 9,
      bestScoreGame: 99999,
      bestTimeCorrect: 99,
      bestSurvivalCorrect: 99,
      guideOpened: true,
      exported: 1,
      night: true
    };
    const ids = newlyUnlocked(maxed, {});
    expect(ids.sort()).toEqual(ACHIEVEMENTS.map(a => a.id).sort());
    expect(ids).toContain(PLATINUM_ID);
    const almost = Object.fromEntries(ids.filter(i => i !== PLATINUM_ID && i !== 'racha20').map(i => [i, '2026-10-26T00:00:00.000Z']));
    expect(newlyUnlocked({ ...maxed, bestStreak: 5 }, almost)).not.toContain(PLATINUM_ID);
  });

  it('el progreso se acota a la meta y el platino cuenta los demás', () => {
    const s = { ...emptyStats(), correct: 1000 };
    const centenario = ACHIEVEMENTS.find(a => a.id === 'centenario')!;
    expect(progressOf(centenario, s, {})).toEqual([100, 100]);
    const plat = ACHIEVEMENTS.find(a => a.id === PLATINUM_ID)!;
    expect(progressOf(plat, s, { centenario: '2026-10-26T00:00:00.000Z' })).toEqual([1, ACHIEVEMENTS.length - 1]);
  });

  it('sanitizeAch ignora ids desconocidos y fechas inválidas', () => {
    expect(sanitizeAch({ primer_nombre: '2026-10-26T00:00:00.000Z', inventado: '2026-10-26T00:00:00.000Z', centenario: 'ayer' })).toEqual({
      primer_nombre: '2026-10-26T00:00:00.000Z'
    });
  });
});

describe('respaldo de progreso', () => {
  const item = sampleItem();
  const local: LocalData = {
    best: { classic: 1200, time: 300 },
    errs: [item],
    stats: { ...emptyStats(), correct: 50, bestStreak: 7 },
    ach: { primer_nombre: '2026-10-20T10:00:00.000Z' },
    achOn: false
  };

  it('exportar y volver a leer da lo mismo', () => {
    const text = JSON.stringify(buildSnapshot(local, new Date('2026-10-26T12:00:00Z')));
    const res = parseSnapshot(text);
    expect(res.ok).toBe(true);
    if (res.ok) {
      const { app, v, exportedAt, ...data } = res.snap;
      expect(app).toBe('nomenclatura-organica');
      expect(v).toBe(2);
      expect(exportedAt).toBe('2026-10-26T12:00:00.000Z');
      expect(data).toEqual(local);
    }
  });

  it('rechaza texto roto, otros archivos y versiones futuras', () => {
    expect(parseSnapshot('esto no es json').ok).toBe(false);
    expect(parseSnapshot('null').ok).toBe(false);
    expect(parseSnapshot('{"app":"otra-app","v":2}')).toMatchObject({ ok: false, error: expect.stringContaining('no es un respaldo') });
    expect(parseSnapshot('{"app":"nomenclatura-organica","v":99}')).toMatchObject({ ok: false, error: expect.stringContaining('versión más nueva') });
  });

  it('acepta respaldos v1 antiguos y migra sus contadores', () => {
    const old = {
      app: 'nomenclatura-organica',
      v: 1,
      best: { '1-0-0-0': 8 },
      stats: { ok: 12, c0: 5, c2: 7, adv: 3, ez: 2, rep: 1, max: 6 },
      errs: [item]
    };
    const res = parseSnapshot(JSON.stringify(old));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.snap.best).toEqual({});
      expect(res.snap.errs).toHaveLength(1);
      expect(res.snap.stats).toMatchObject({ correct: 12, answered: 12, bestStreak: 6, stereoCorrect: 2, reviewFixed: 1 });
      expect(res.snap.stats.byCat['0']).toBe(5);
      expect(res.snap.stats.byLevel['2']).toBe(3);
    }
  });

  it('filtra valores inválidos dentro de un respaldo válido', () => {
    const res = parseSnapshot(JSON.stringify({
      app: 'nomenclatura-organica',
      v: 2,
      best: { classic: -5, time: 80, otro: 9 },
      errs: [item, { spec: { n: 999 }, cat: 0, lvl: 0, kind: 0 }, item],
      stats: { correct: 'mucho' },
      ach: { inventado: 'x' }
    }));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.snap.best).toEqual({ time: 80 });
      expect(res.snap.errs).toHaveLength(1);
      expect(res.snap.stats.correct).toBe(0);
      expect(res.snap.ach).toEqual({});
    }
    expect(cleanBest({ classic: 0, survival: 20 })).toEqual({ survival: 20 });
    expect(cleanErrs('basura')).toEqual([]);
  });

  it('combinar conserva los mejores valores, une errores y toma la fecha más antigua', () => {
    const other = genQuestion({ ...CFG, cat: '2' }, { seed: 'OTRO' }).item;
    const inc: LocalData = {
      best: { classic: 900, time: 500, survival: 40 },
      errs: [item, other],
      stats: { ...emptyStats(), correct: 80, bestStreak: 3 },
      ach: { primer_nombre: '2026-10-10T08:00:00.000Z', centenario: '2026-10-22T09:00:00.000Z' },
      achOn: true
    };
    const { data, report } = mergeData(local, inc);
    expect(data.best).toEqual({ classic: 1200, time: 500, survival: 40 });
    expect(data.errs).toHaveLength(2);
    expect(data.stats).toMatchObject({ correct: 80, bestStreak: 7 });
    expect(data.ach).toEqual({
      primer_nombre: '2026-10-10T08:00:00.000Z',
      centenario: '2026-10-22T09:00:00.000Z'
    });
    expect(data.achOn).toBe(true);
    expect(report).toEqual({ records: 2, errors: 1, achievements: 1 });
  });
});
