import { useCallback, useRef, useState } from 'react';
import {
  buildQuestion,
  cleanBest,
  cleanErrs,
  genQuestion,
  keyOfItem,
  lsDel,
  lsGet,
  lsSet,
  norm,
  sanitizeConfig,
  scoreOf
} from '../lib';
import type { AnswerEvent, Config, GameEvent, Item, Mode, Question, ScoreBreakdown } from '../lib';

export interface Last {
  frac: number;
  full: boolean;
  pts: ScoreBreakdown;
  elapsed: number;
  d: { val?: string; sel?: number };
}

export interface Run {
  cfg: Config;
  mode: Mode;
  review: boolean;
  challenge: boolean;
  seed: string;
  /** secuencia fija del repaso de errores (si no es null) */
  queue: Item[] | null;
  score: number;
  streak: number;
  bestStreak: number;
  answered: number;
  correct: number;
  lives: number;
  timeLeft: number;
  total: number;
  qn: number;
  recent: string[];
  misses: Question[];
  sumTime: number;
  q: Question;
  phase: 'ask' | 'fb';
  qStart: number;
  hints: number;
  /** pistas usadas en toda la partida */
  totalHints: number;
  last: Last | null;
  done: boolean;
  newRecord: boolean;
}

export interface Answer {
  sel?: number;
  val?: string;
}

export interface GameCallbacks {
  onAnswer?: (e: AnswerEvent) => void;
  onFinish?: (e: GameEvent) => void;
}

const TIME_LIMIT = 60;
const CLASSIC_TOTAL = 10;
const MAX_RECENT = 4;
const MAX_ERRS = 60;

/** Última pregunta de una partida (el tiempo se maneja aparte en Contrarreloj) */
export const isLastQuestion = (r: Run): boolean =>
  r.mode === 'survival'
    ? r.lives <= 0
    : (r.mode === 'classic' || r.mode === 'practice') && r.qn >= r.total;

const isOver = (r: Run): boolean => isLastQuestion(r) || (r.mode === 'time' && r.timeLeft <= 0);

function nextQuestion(r: Run, qn: number, recent: string[]): Question {
  if (r.queue) {
    const item = r.queue[Math.min(qn - 1, r.queue.length - 1)];
    const built = buildQuestion(item);
    if (built) return built;
  }
  return genQuestion(r.cfg, { seed: r.challenge ? r.seed : undefined, n: qn - 1, recent });
}

function withQuestion(r: Run): Run {
  const qn = r.qn + 1;
  const q = nextQuestion(r, qn, r.recent);
  const keep = r.queue ? 0 : MAX_RECENT;
  const recent = keep ? [...r.recent, q.key].slice(-keep) : [];
  return { ...r, q, recent, qn, phase: 'ask', hints: 0, last: null, qStart: performance.now() };
}

export function useGame(callbacks: GameCallbacks = {}) {
  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;
  const runRef = useRef<Run | null>(null);
  const bestRef = useRef<Record<string, number>>(cleanBest(lsGet('no:best', {})));
  const errsRef = useRef<Item[]>(cleanErrs(lsGet('no:err', [])));
  const [run, setRun] = useState<Run | null>(null);
  const [best, setBest] = useState(bestRef.current);
  const [errs, setErrs] = useState(errsRef.current);

  const update = (r: Run | null) => {
    runRef.current = r;
    setRun(r);
  };
  const saveErrs = (next: Item[]) => {
    errsRef.current = next;
    setErrs(next);
    lsSet('no:err', next);
  };

  const finishRun = (r: Run): Run => {
    let newRecord = false;
    if (!r.review && !r.challenge && r.mode !== 'practice' && r.score > (bestRef.current[r.mode] ?? 0)) {
      bestRef.current = { ...bestRef.current, [r.mode]: r.score };
      setBest(bestRef.current);
      lsSet('no:best', bestRef.current);
      newRecord = r.score > 0;
    }
    cbRef.current.onFinish?.({
      mode: r.mode,
      review: r.review,
      correct: r.correct,
      answered: r.answered,
      total: r.total,
      score: r.score,
      hints: r.totalHints
    });
    return { ...r, done: true, newRecord };
  };

  /** Empieza una partida; con `seed` se juega el desafío fijo de 10 preguntas */
  const start = (cfg: Config, review = false, seed = ''): boolean => {
    const clean = sanitizeConfig(cfg);
    const challenge = !!seed;
    if (review) {
      const queue = cleanErrs(errsRef.current).slice(-10);
      const first = queue.length ? buildQuestion(queue[0]) : null;
      if (!first) return false;
      update({
        cfg: clean,
        mode: 'classic',
        review: true,
        challenge: false,
        seed: '',
        queue,
        score: 0,
        streak: 0,
        bestStreak: 0,
        answered: 0,
        correct: 0,
        lives: 3,
        timeLeft: TIME_LIMIT,
        total: queue.length,
        qn: 1,
        recent: [],
        misses: [],
        sumTime: 0,
        q: first,
        phase: 'ask',
        qStart: performance.now(),
        hints: 0,
        totalHints: 0,
        last: null,
        done: false,
        newRecord: false
      });
      return true;
    }
    const mode: Mode = challenge ? 'classic' : clean.mode;
    const total = mode === 'classic' || mode === 'practice' ? CLASSIC_TOTAL : 0;
    const first = genQuestion(clean, { seed: challenge ? seed : undefined, n: 0 });
    update({
      cfg: { ...clean, mode },
      mode,
      review: false,
      challenge,
      seed,
      queue: null,
      score: 0,
      streak: 0,
      bestStreak: 0,
      answered: 0,
      correct: 0,
      lives: 3,
      timeLeft: TIME_LIMIT,
      total,
      qn: 1,
      recent: [first.key],
      misses: [],
      sumTime: 0,
      q: first,
      phase: 'ask',
      qStart: performance.now(),
      hints: 0,
      totalHints: 0,
      last: null,
      done: false,
      newRecord: false
    });
    return true;
  };

  const submit = (ans: Answer) => {
    const r = runRef.current;
    if (!r || r.phase !== 'ask' || r.done) return;
    const q = r.q;
    const kind = q.item.kind;
    const elapsed = (performance.now() - r.qStart) / 1000;
    const d: Last['d'] = {};
    let full = false;
    if (kind === 0) {
      d.val = ans.val ?? '';
      full = !!d.val.trim() && q.q.named.alts.some(a => norm(a) === norm(d.val as string));
    } else {
      d.sel = ans.sel;
      const chosen = ans.sel !== undefined ? q.opts[ans.sel] : undefined;
      full = !!chosen && norm(chosen.named.name) === norm(q.q.named.name);
    }
    const pts = scoreOf({
      level: q.item.lvl + 1,
      elapsed: r.mode === 'practice' ? Infinity : elapsed,
      streak: full ? r.streak : 0,
      hints: r.hints,
      frac: full ? 1 : 0
    });
    const streak = full ? r.streak + 1 : 0;
    const misses = !full && !r.misses.some(m => m.key === q.key) ? [...r.misses, q] : r.misses;
    const next: Run = {
      ...r,
      phase: 'fb',
      score: r.score + pts.total,
      answered: r.answered + 1,
      correct: r.correct + (full ? 1 : 0),
      streak,
      bestStreak: Math.max(r.bestStreak, streak),
      sumTime: r.sumTime + elapsed,
      lives: !full && r.mode === 'survival' ? r.lives - 1 : r.lives,
      misses,
      last: { frac: full ? 1 : 0, full, pts, elapsed, d }
    };
    if (!full) {
      if (!errsRef.current.some(e => keyOfItem(e) === q.key)) saveErrs([...errsRef.current, q.item].slice(-MAX_ERRS));
    } else if (r.review) {
      if (errsRef.current.some(e => keyOfItem(e) === q.key)) saveErrs(errsRef.current.filter(e => keyOfItem(e) !== q.key));
    }
    cbRef.current.onAnswer?.({
      cat: q.item.cat,
      lvl: q.item.lvl,
      kind,
      stereo: !!q.q.named.stereo?.req,
      full,
      elapsed,
      hints: r.hints,
      review: r.review,
      streak,
      hour: new Date().getHours()
    });
    update(next);
  };

  const next = () => {
    const r = runRef.current;
    if (!r || r.phase !== 'fb') return;
    update(isOver(r) ? finishRun(r) : withQuestion(r));
  };

  const hint = () => {
    const r = runRef.current;
    if (r && r.phase === 'ask' && r.hints < 2) update({ ...r, hints: r.hints + 1, totalHints: r.totalHints + 1 });
  };

  /** Cuenta atrás de Contrarreloj; se detiene mientras se muestra la respuesta */
  const tick = useCallback((dt: number) => {
    const r = runRef.current;
    if (!r || r.done || r.phase !== 'ask' || r.mode !== 'time') return;
    const timeLeft = r.timeLeft - dt;
    update(timeLeft <= 0 ? finishRun({ ...r, timeLeft: 0 }) : { ...r, timeLeft });
  }, []);

  const quit = () => update(null);

  /** Datos guardados en el dispositivo, para exportarlos */
  const data = () => ({ best: bestRef.current, errs: errsRef.current });

  /** Reemplaza récords y errores (se usa al importar un respaldo ya combinado) */
  const replaceData = (d: { best: Record<string, number>; errs: Item[] }) => {
    bestRef.current = d.best;
    setBest(d.best);
    lsSet('no:best', d.best);
    saveErrs(d.errs);
  };

  const again = () => {
    const r = runRef.current;
    if (!r) return;
    start(r.cfg, r.review, r.challenge ? r.seed : '');
  };

  /** Borra récords y errores por repasar del dispositivo */
  const resetAll = () => {
    bestRef.current = {};
    errsRef.current = [];
    setBest({});
    setErrs([]);
    lsDel('no:best');
    lsDel('no:err');
  };

  return { run, best, errs, start, submit, next, hint, tick, quit, again, data, replaceData, resetAll };
}
