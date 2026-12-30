import type { Q } from '../lib/chem';

const L = 52;
type P = [number, number];

/** step: 0 sin ayudas, 1 cadena principal, 2 numeración, 3 sustituyentes */
export function layout({ mol, named }: Q, skeletal: boolean) {
  const { nb, dbl, spec: { n, ring } } = mol;
  const st = named.stereo;
  // con cis/trans o E/Z la cadena va en zigzag también en la fórmula condensada
  const zig = skeletal || !!st;
  const R = L / (2 * Math.sin(Math.PI / n));
  const turn = (i: number) => (2 * Math.PI * i) / n - Math.PI / 2;
  const pos: P[] = [];
  for (let i = 0; i < n; i++)
    pos[i] = ring ? [R * Math.cos(turn(i)), R * Math.sin(turn(i))] : zig ? [i * L * 0.87, i % 2 ? -L / 2 : 0] : [i * L * 1.2, 0];
  const bend = zig ? Math.PI / 3 : Math.PI / 2;
  const put = (v: number, from: number, a: number) => {
    pos[v] = [pos[from][0] + L * Math.cos(a), pos[from][1] + L * Math.sin(a)];
    const kids = nb[v].filter(k => k !== from);
    kids.forEach((k, j) => put(k, v, a + (kids.length === 1 ? (zig ? bend : 0) : j ? -bend : bend)));
  };
  for (let i = 0; i < n; i++) {
    const subs = nb[i].filter(v => v >= n);
    const out = ring ? turn(i) : i % 2 ? -Math.PI / 2 : Math.PI / 2;
    const p = !ring && subs.length === 2 && dbl.includes(i) ? dbl[0] + dbl[1] - i : -1;
    const axis = p < 0 ? 0 : Math.atan2(pos[p][1] - pos[i][1], pos[p][0] - pos[i][0]);
    subs.forEach((v, j) => put(v, i, p >= 0 ? axis + (j ? -2 : 2) * Math.PI / 3 : subs.length < 2 ? out : ring || zig ? out + (j ? -0.55 : 0.55) : j ? -out : out));
  }
  if (st) {
    const [ax, ay] = pos[st.a], dx = pos[st.b][0] - ax, dy = pos[st.b][1] - ay;
    const side = (k: number) => Math.sign(dx * (pos[k][1] - ay) - dy * (pos[k][0] - ax));
    if ((side(st.hi[0]) === side(st.hi[1])) !== st.z) {
      // se refleja la mitad del segundo carbono a través del doble enlace
      const half = [st.b];
      for (const u of half) for (const v of nb[u]) if (v !== st.a && !half.includes(v)) half.push(v);
      for (const k of half) {
        const t = ((pos[k][0] - ax) * dx + (pos[k][1] - ay) * dy) / (dx * dx + dy * dy);
        pos[k] = [2 * (ax + t * dx) - pos[k][0], 2 * (ay + t * dy) - pos[k][1]];
      }
    }
  }
  return pos;
}

/** step: 0 sin ayudas, 1 cadena, 2 numeración, 3 sustituyentes, 4 prioridades */
export function Molecule({ q, skeletal, step = 0 }: { q: Q; skeletal: boolean; step?: number }) {
  const { mol: { el, nb, dbl, spec: { n, ring } }, named } = q;
  const pos = layout(q, skeletal);
  const st = named.stereo;
  const { path, groups } = named;
  const subAtoms = new Set(groups.flatMap(g => g.atoms));
  const isMain = (a: number, b: number) => {
    const i = path.indexOf(a), j = path.indexOf(b);
    return i >= 0 && j >= 0 && (Math.abs(i - j) === 1 || (ring && Math.abs(i - j) === n - 1));
  };
  const label = (i: number) => {
    if (el[i] !== 'C') return el[i];
    if (skeletal) return '';
    const h = 4 - nb[i].length - (dbl.includes(i) ? 1 : 0);
    return ['C', 'CH', 'CH₂', 'CH₃', 'CH₄'][h];
  };
  const xs = pos.map(p => p[0]), ys = pos.map(p => p[1]);
  const x = Math.min(...xs) - 34, y = Math.min(...ys) - 34, w = Math.max(...xs) - x + 34, h = Math.max(...ys) - y + 34;
  return (
    <svg className="mol" viewBox={`${x} ${y} ${w} ${h}`} style={{ maxWidth: w * 1.4 }} role="img" aria-label="Estructura de la molécula">
      {nb.flatMap((list, a) => list.filter(b => b > a).map(b => {
        const [x1, y1] = pos[a], [x2, y2] = pos[b];
        const d = Math.hypot(x2 - x1, y2 - y1);
        const double = dbl.includes(a) && dbl.includes(b);
        const cls = step >= 1 && isMain(a, b) ? 'main' : step >= 3 && (subAtoms.has(a) || subAtoms.has(b)) ? 'sub' : '';
        return (double ? [-3.5, 3.5] : [0]).map(o => {
          const ox = (-(y2 - y1) / d) * o, oy = ((x2 - x1) / d) * o;
          return <line key={`${a}-${b}-${o}`} className={cls} x1={x1 + ox} y1={y1 + oy} x2={x2 + ox} y2={y2 + oy} />;
        });
      }))}
      {el.map((_, i) => label(i) && <text key={i} x={pos[i][0]} y={pos[i][1]} className={step >= 3 && subAtoms.has(i) ? 'sub' : ''}>{label(i)}</text>)}
      {step === 4 && st?.req && st.hi.map(k => <circle key={`h${k}`} cx={pos[k][0]} cy={pos[k][1]} r={15} />)}
      {step >= 2 && path.map((a, i) => <text key={`n${a}`} className="num" x={pos[a][0] - 13} y={pos[a][1] - 15}>{i + 1}</text>)}
    </svg>
  );
}
