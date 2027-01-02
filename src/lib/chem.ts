import { rand, seeded, shuffle } from './math';
import type { Rng } from './math';

export type Sub = 'metil' | 'etil' | 'n-propil' | 'isopropil' | 'sec-butil' | 'isobutil' | 'ter-butil' | 'fluoro' | 'cloro' | 'bromo' | 'yodo';
export interface Spec { ring: boolean; n: number; db: number; subs: [number, Sub][]; z?: boolean; req?: boolean }
export interface Mol { spec: Spec; el: string[]; nb: number[][]; dbl: number[] }
export interface Group { loc: number; name: string; atoms: number[] }
export interface Named { name: string; parent: string; alts: string[]; path: number[]; groups: Group[]; tie: boolean; stereo?: Stereo }
export interface Stereo { z: boolean; req: boolean; dis: boolean; a: number; b: number; hi: number[]; text: string[]; tag: string }
export interface Q { mol: Mol; named: Named }
/** Datos mínimos para regenerar una pregunta (se guardan en el repaso de errores) */
export interface Item { spec: Spec; cat: number; lvl: number; kind: number; substituents?: Sub[] }

const HAL: Partial<Record<string, string>> = { fluoro: 'F', cloro: 'Cl', bromo: 'Br', yodo: 'I' };
const STEM = ['', 'met', 'et', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec'];

export function build(spec: Spec): Mol | null {
  const { n, ring, db, subs } = spec;
  const el: string[] = Array(n).fill('C');
  const nb: number[][] = el.map(() => []);
  const link = (a: number, b: number) => { nb[a].push(b); nb[b].push(a); };
  const add = (p: number, e = 'C') => { el.push(e); nb.push([]); link(p, el.length - 1); return el.length - 1; };
  for (let i = 0; i < n - 1; i++) link(i, i + 1);
  if (ring) link(n - 1, 0);
  for (const [p, s] of subs) {
    const h = HAL[s];
    if (h) { add(p, h); continue; }
    const c = add(p);
    if (s === 'etil') add(c);
    if (s === 'n-propil') { const d = add(c); add(d); }
    if (s === 'isopropil') { add(c); add(c); }
    if (s === 'sec-butil') { add(c); const d = add(c); add(d); }
    if (s === 'isobutil') { const d = add(c); add(d); add(d); }
    if (s === 'ter-butil') { add(c); add(c); add(c); }
  }
  const dbl = db < 0 ? [] : [db, (db + 1) % n];
  const over = el.some((e, i) => e === 'C' && nb[i].length + (dbl.includes(i) ? 1 : 0) > 4);
  return over ? null : { spec, el, nb, dbl };
}

function branch(m: Mol, from: number, root: number) {
  if (m.el[root] !== 'C') return { name: Object.keys(HAL).find(k => HAL[k] === m.el[root])!, atoms: [root] };
  const atoms = [root];
  const seen = new Set([from, root]);
  for (const a of atoms) for (const b of m.nb[a]) if (!seen.has(b)) { seen.add(b); atoms.push(b); }
  const rootDegree = m.nb[root].length;
  const branchedInside = atoms.slice(1).some(a => m.nb[a].length >= 3);
  let name = '';
  if (!atoms.some(a => m.el[a] !== 'C')) {
    if (atoms.length === 1) name = 'metil';
    else if (atoms.length === 2) name = 'etil';
    else if (atoms.length === 3) name = rootDegree === 3 ? 'isopropil' : 'n-propil';
    else if (atoms.length === 4) name = rootDegree === 4 ? 'ter-butil' : rootDegree === 3 ? 'sec-butil' : branchedInside ? 'isobutil' : '';
  }
  return { name, atoms };
}

function paths(m: Mol): number[][] {
  const { n, ring } = m.spec;
  if (ring) return Array.from({ length: n }, (_, s) => [1, -1].map(d => Array.from({ length: n }, (_, k) => (s + d * k + n) % n))).flat();
  const out: number[][] = [];
  const walk = (p: number[]) => {
    if (p.length > 1) out.push(p);
    for (const b of m.nb[p[p.length - 1]]) if (m.el[b] === 'C' && !p.includes(b)) walk([...p, b]);
  };
  m.el.forEach((e, i) => e === 'C' && walk([i]));
  return out;
}

const cmp = (a: number[], b: number[]) => { const i = a.findIndex((x, k) => x !== b[k]); return i < 0 ? 0 : a[i] - b[i]; };

const NUM: Record<string, number> = { H: 1, C: 6, F: 9, Cl: 17, Br: 35, I: 53 };
type N = [atom: number, from: number];

/** Prioridad CIP, esfera por esfera (los sustituyentes no tienen ciclos ni dobles enlaces) */
function cip(m: Mol, x: N, y: N): number {
  const num = (a: number) => NUM[m.el[a]];
  if (num(x[0]) !== num(y[0])) return num(x[0]) - num(y[0]);
  const kids = ([a, p]: N) => m.nb[a].filter(k => k !== p).map((k): N => [k, a]).sort((u, v) => cip(m, v, u));
  const set = (n: N) => {
    const k = kids(n).map(c => num(c[0]));
    return m.el[n[0]] === 'C' ? [...k, ...Array<number>(3 - k.length).fill(1)].sort((u, v) => v - u) : k;
  };
  for (let A = [x], B = [y]; A.length; A = A.flatMap(kids), B = B.flatMap(kids))
    for (let i = 0; i < A.length; i++) { const d = cmp(set(A[i]), set(B[i])); if (d) return d; }
  return 0;
}

function stereoOf(m: Mol): Stereo | undefined {
  const { z, req = false, ring } = m.spec;
  if (z === undefined || ring || !m.dbl.length) return;
  const [a, b] = m.dbl;
  const side = (c: number, other: number) => {
    const s = m.nb[c].filter(k => k !== other).sort((u, v) => cip(m, [v, c], [u, c]));
    if (!s.length || (s.length === 2 && !cip(m, [s[0], c], [s[1], c]))) return;
    const label = (k: number) => branch(m, c, k).name || 'el resto de la cadena';
    return { hi: s[0], h: s.length === 1, text: `${label(s[0])} > ${s.length === 1 ? 'H' : label(s[1])}` };
  };
  const A = side(a, b), B = side(b, a);
  if (!A || !B) return;
  const dis = A.h && B.h;
  const tag = dis ? (z ? 'cis' : 'trans') : z ? '(Z)' : '(E)';
  return { z, req, dis, a, b, hi: [A.hi, B.hi], text: [A.text, B.text], tag };
}

/** Nombre IUPAC; la cadena principal contiene el doble enlace */
export function nameOf(m: Mol): Named | null {
  const { ring } = m.spec;
  const found = paths(m).flatMap(path => {
    let dloc = 0;
    if (m.dbl.length) {
      dloc = path.findIndex((a, i) => m.dbl.includes(a) && m.dbl.includes(path[i + 1])) + 1;
      if (!dloc || (ring && dloc !== 1)) return [];
    }
    const groups: Group[] = path.flatMap((at, i) => m.nb[at].filter(b => !path.includes(b)).map(b => ({ loc: i + 1, ...branch(m, at, b) })));
    const alpha = [...groups].sort((a, b) => a.name.localeCompare(b.name) || a.loc - b.loc);
    const key = [-path.length, -groups.length, dloc, ...groups.map(g => g.loc).sort((a, b) => a - b), ...alpha.map(g => g.loc)];
    return [{ path, groups: alpha, dloc, key }];
  }).sort((a, b) => cmp(a.key, b.key));
  const best = found[0];
  if (!best || best.groups.some(g => !g.name)) return null;
  const { path, groups, dloc } = best;
  const len = path.length;
  const bare = ring && !dloc && groups.length === 1;
  const prefix = [...new Set(groups.map(g => g.name))].map(name => {
    const locs = groups.filter(g => g.name === name).map(g => g.loc);
    return (bare ? '' : `${locs.join(',')}-`) + ['', '', 'di', 'tri', 'tetra'][locs.length] + name;
  }).join('-');
  const cyc = ring ? 'ciclo' : '';
  const parent = cyc + STEM[len] + (!dloc ? 'ano' : ring || len < 4 ? 'eno' : `-${dloc}-eno`);
  const join = (p: string, sep = '') => prefix + (p[0] >= '0' && p[0] <= '9' && prefix ? '-' : sep) + p;
  const name = join(parent);
  const alts = [name];
  if (groups.some(g => g.name === 'n-propil')) alts.push(name.replace(/n-propil/g, 'propil'));
  if (groups.some(g => g.name === 'ter-butil')) alts.push(name.replace(/ter-butil/g, 'tert-butil'));
  if (dloc && !ring && len > 3) alts.push(prefix + (prefix ? '-' : '') + `${dloc}-${STEM[len]}eno`);
  if (dloc && ring) alts.push(join(`${cyc}${STEM[len]}-1-eno`));
  if (bare) alts.push(`1-${name}`);
  if (!ring && len === 3 && !dloc && groups.length === 1 && groups[0].name === 'metil') alts.push('metilpropano');
  const tie = found.some(f => f.path.length === len && f.groups.length < groups.length);
  const stereo = stereoOf(m);
  if (!stereo) return { name, parent, alts, path, groups, tie };
  const tagged = alts.flatMap(x => [`${stereo.tag}-${x}`, ...(stereo.dis ? [`(${stereo.z ? 'Z' : 'E'})-${x}`] : [])]);
  return { name: stereo.req ? `${stereo.tag}-${name}` : name, parent, alts: stereo.req ? tagged : [...alts, ...tagged], path, groups, tie, stereo };
}

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

export function diagnose(answer: string, x: Named): string {
  const a = norm(answer), b = norm(x.name);
  const bare = (s: string) => norm(s.replace(/^\s*\(?(cis|trans|[ez])(\)|-|\s)-?/i, ''));
  if (x.stereo?.req && bare(answer) === bare(x.name)) return 'El resto está bien: revisa la geometría (cis/trans o E/Z).';
  const letters = (s: string) => s.replace(/\d/g, '');
  const sorted = (s: string) => [...letters(s)].sort().join('');
  if (letters(a) === letters(b)) return 'Los nombres están bien: revisa los localizadores (la numeración).';
  if (sorted(a) === sorted(b)) return 'Revisa el orden alfabético de los sustituyentes.';
  if (!letters(a).endsWith(letters(norm(x.parent)))) return 'Revisa la cadena o anillo principal y su terminación.';
  return 'La base está bien: revisa los sustituyentes y los prefijos di-, tri-.';
}

let rng: Rng = Math.random;
const rnd = (n: number) => rand(n, rng);
const pick = <T,>(a: T[]) => a[rnd(a.length)];
export const toQ = (s: Spec): Q | null => { const mol = build(s); const named = mol && nameOf(mol); return mol && named ? { mol, named } : null; };
const ALL_SUBS: Sub[] = ['metil', 'etil', 'n-propil', 'isopropil', 'sec-butil', 'isobutil', 'ter-butil', 'fluoro', 'cloro', 'bromo', 'yodo'];
const pool = (lvl: number, allowed: Sub[] = ALL_SUBS): Sub[] => {
  const base: Sub[] = lvl === 0 ? ['metil', 'cloro', 'bromo'] : lvl === 1 ? ['metil', 'metil', 'cloro', 'bromo', 'fluoro', 'yodo'] : ['metil', 'etil', 'etil', 'n-propil', 'isopropil', 'sec-butil', 'isobutil', 'ter-butil', 'cloro', 'bromo'];
  const filtered = base.filter(s => allowed.includes(s));
  const extras = allowed.filter(s => !base.includes(s));
  return [...filtered, ...extras].length ? [...filtered, ...extras] : [allowed[0] ?? 'metil'];
};
const place = (s: Sub, n: number, ring: boolean) => ring || HAL[s] ? rnd(n) : 1 + rnd(n - 2);

/** cat: 0 alcanos, 1 cicloalcanos, 2 alquenos, 3 cicloalquenos; lvl: 0 a 2 */
export function generate(cat: number, lvl: number, allowed: Sub[] = ALL_SUBS): Q {
  const ring = cat % 2 === 1;
  for (;;) {
    const n = ring ? 4 + rnd(lvl + 2) : 3 + lvl + rnd(3);
    const k = cat > 1 && !lvl ? rnd(2) : lvl + 1;
    const subs = Array.from({ length: k }, (): [number, Sub] => { const s = pick(pool(lvl, allowed)); return [place(s, n, ring), s]; });
    const q = toQ({ ring, n, db: cat > 1 ? (ring ? 0 : rnd(n - 1)) : -1, subs, ...(cat === 2 && { z: rnd(2) === 0, req: lvl === 2 }) });
    if (q) return q;
  }
}

/** La correcta y tres parecidas (se mueve un grupo o el doble enlace), mezcladas */
export function options(q: Q, cat: number, lvl: number, allowed: Sub[] = ALL_SUBS): Q[] {
  const out = [q];
  const flip = q.named.stereo?.req && toQ({ ...q.mol.spec, z: !q.mol.spec.z });
  if (flip) out.push(flip);
  for (let t = 0; out.length < 4; t++) {
    const s: Spec = { ...q.mol.spec, subs: q.mol.spec.subs.map(([p, x]) => [p, x]) };
    if (s.db >= 0 && !s.ring && rnd(3) === 0) s.db = rnd(s.n - 1);
    else if (s.subs.length) { const u = pick(s.subs); if (rnd(4) === 0) u[1] = pick(pool(lvl, allowed)); u[0] = place(u[1], s.n, s.ring); }
    else s.n = 4 + rnd(4);
    const c = t < 80 ? toQ(s) : generate(cat, lvl, allowed);
    if (c && out.every(o => o.named.name !== c.named.name)) out.push(c);
  }
  return shuffle(out, rng);
}

/** Con semilla, todos reciben la misma pregunta y las mismas alternativas */
export function question(cat: number, lvl: number, seed?: string, allowed: Sub[] = ALL_SUBS) {
  if (seed) rng = seeded(seed);
  const q = generate(cat, lvl, allowed);
  const opts = options(q, cat, lvl, allowed);
  rng = Math.random;
  return { q, opts };
}
