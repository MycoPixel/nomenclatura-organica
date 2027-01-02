import { expect, test } from 'vitest';
import { build, generate, nameOf, options, question } from './chem';
import type { Spec } from './chem';
import { layout } from '../components/Mol';

const name = (n: number, subs: Spec['subs'], db = -1, ring = false) => nameOf(build({ n, subs, db, ring })!)!.name;

test('nombres conocidos', () => {
  expect(name(5, [[3, 'metil']])).toBe('2-metilpentano');
  expect(name(5, [[2, 'etil']])).toBe('3-etilpentano');
  expect(name(12, [[5, 'n-propil']])).toBe('6-n-propildodecano');
  expect(name(12, [[5, 'isopropil']])).toBe('6-isopropildodecano');
  expect(name(12, [[5, 'sec-butil']])).toBe('6-sec-butildodecano');
  expect(name(12, [[5, 'isobutil']])).toBe('6-isobutildodecano');
  expect(name(12, [[5, 'ter-butil']])).toBe('6-ter-butildodecano');
  expect(name(4, [[1, 'etil']])).toBe('3-metilpentano');
  expect(name(6, [[1, 'metil'], [1, 'metil'], [3, 'etil']])).toBe('4-etil-2,2-dimetilhexano');
  expect(name(4, [[1, 'cloro'], [2, 'bromo']])).toBe('2-bromo-3-clorobutano');
  expect(name(5, [[3, 'metil']], 1)).toBe('4-metilpent-2-eno');
  expect(name(6, [], -1, true)).toBe('ciclohexano');
  expect(name(6, [[0, 'metil'], [2, 'bromo']], -1, true)).toBe('1-bromo-3-metilciclohexano');
  expect(name(6, [[2, 'metil']], 0, true)).toBe('3-metilciclohexeno');
  expect(name(6, [[1, 'metil']], 0, true)).toBe('1-metilciclohexeno');
});

test('genera preguntas con 4 alternativas distintas en todos los niveles', () => {
  for (let cat = 0; cat < 4; cat++) for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 100; i++) {
    const q = generate(cat, lvl);
    expect(new Set(options(q, cat, lvl).map(o => o.named.name)).size).toBe(4);
  }
});

test('el desafío repite la pregunta y las alternativas', () => {
  const run = () => question(2, 2, 'ABC:3').opts.map(o => o.named.name);
  expect(run()).toEqual(run());
});

test('cis/trans, E/Z y su dibujo', () => {
  const make = (n: number, db: number, subs: Spec['subs'], z: boolean) => {
    const mol = build({ ring: false, n, db, subs, z, req: true })!;
    return { mol, named: nameOf(mol)! };
  };
  expect(make(4, 1, [], true).named.name).toBe('cis-but-2-eno');
  expect(make(4, 1, [], false).named.name).toBe('trans-but-2-eno');
  expect(make(5, 1, [[2, 'metil']], true).named.name).toBe('(Z)-3-metilpent-2-eno');
  expect(make(3, 0, [[0, 'bromo'], [0, 'cloro']], false).named.name).toBe('(E)-1-bromo-1-cloropropeno');
  expect(make(3, 0, [[1, 'cloro']], true).named.stereo).toBeUndefined();
  for (let i = 0; i < 500; i++) {
    const q = generate(2, 2);
    const st = q.named.stereo;
    if (!st) continue;
    for (const skeletal of [true, false]) {
      const p = layout(q, skeletal);
      const [ax, ay] = p[st.a], [bx, by] = p[st.b];
      const side = (k: number) => Math.sign((bx - ax) * (p[k][1] - ay) - (by - ay) * (p[k][0] - ax));
      expect(side(st.hi[0]) === side(st.hi[1])).toBe(st.z);
    }
  }
});
