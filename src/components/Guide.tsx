import { CAT_IDS, CAT_INFO, RULES } from '../constants';
import type { Sub } from '../lib/chem';

const STEMS: [string, string, string, string][] = [
  ['1', 'met-', 'metano', '—'],
  ['2', 'et-', 'etano', 'eteno'],
  ['3', 'prop-', 'propano', 'propeno'],
  ['4', 'but-', 'butano', 'buteno'],
  ['5', 'pent-', 'pentano', 'penteno'],
  ['6', 'hex-', 'hexano', 'hexeno'],
  ['7', 'hept-', 'heptano', 'hepteno'],
  ['8', 'oct-', 'octano', 'octeno'],
  ['9', 'non-', 'nonano', 'noneno'],
  ['10', 'dec-', 'decano', 'deceno'],
  ['11', 'undec-', 'undecano', 'undeceno'],
  ['12', 'dodec-', 'dodecano', 'dodeceno']
];

const SUBS: { name: Sub; formula: string; note: string }[] = [
  { name: 'metil', formula: '—CH₃', note: 'Un carbono' },
  { name: 'etil', formula: '—CH₂CH₃', note: 'Dos carbonos' },
  { name: 'n-propil', formula: '—CH₂CH₂CH₃', note: 'Cadena lineal de tres carbonos' },
  { name: 'isopropil', formula: '—CH(CH₃)₂', note: 'Ramificado de tres carbonos' },
  { name: 'sec-butil', formula: '—CH(CH₃)CH₂CH₃', note: 'Unión por un carbono secundario' },
  { name: 'isobutil', formula: '—CH₂CH(CH₃)₂', note: 'Ramificación 2-metilpropil' },
  { name: 'ter-butil', formula: '—C(CH₃)₃', note: 'Unión por un carbono terciario' },
  { name: 'fluoro', formula: '—F', note: 'Halógeno' },
  { name: 'cloro', formula: '—Cl', note: 'Halógeno' },
  { name: 'bromo', formula: '—Br', note: 'Halógeno' },
  { name: 'yodo', formula: '—I', note: 'Halógeno' }
];

type Bond = [number, number, number, number];
const ALKYL_BONDS: Partial<Record<Sub, Bond[]>> = {
  // R–CH3: un solo carbono terminal.
  metil: [[14, 35, 36, 35]],
  // R–CH2–CH3: dos carbonos visibles como vértice y extremo.
  etil: [[14, 35, 32, 35], [32, 35, 58, 17]],
  // R–CH2–CH2–CH3: tres carbonos en cadena zigzag.
  'n-propil': [[14, 35, 29, 35], [29, 35, 52, 17], [52, 17, 75, 35]],
  // R–CH(CH3)2: el carbono unido a R es el punto de ramificación.
  isopropil: [[14, 35, 32, 35], [32, 35, 59, 14], [32, 35, 59, 56]],
  // R–CH(CH3)–CH2–CH3: unión en el carbono secundario.
  'sec-butil': [[14, 35, 32, 35], [32, 35, 59, 13], [32, 35, 59, 56], [59, 56, 84, 56]],
  // R–CH2–CH(CH3)2: el segundo carbono es el centro de la ramificación.
  isobutil: [[14, 35, 30, 35], [30, 35, 53, 18], [53, 18, 78, 4], [53, 18, 78, 43]],
  // R–C(CH3)3: carbono central unido a tres grupos metilo.
  'ter-butil': [[14, 35, 36, 35], [36, 35, 64, 12], [36, 35, 70, 35], [36, 35, 64, 58]]
};
const HALOGENS: Partial<Record<Sub, string>> = { fluoro: 'F', cloro: 'Cl', bromo: 'Br', yodo: 'I' };

function SubstituentDiagram({ name }: { name: Sub }) {
  const halogen = HALOGENS[name];
  return (
    <svg className="sub-diagram" viewBox="0 0 110 70" role="img" aria-label={`Estructura del grupo ${name}; R representa el resto de la molécula`}>
      <text className="sub-r" x="2" y="39">R</text>
      {halogen ? (
        <>
          <line x1="15" y1="35" x2="58" y2="35" />
          <text className="sub-atom" x="72" y="39">{halogen}</text>
        </>
      ) : ALKYL_BONDS[name]?.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
    </svg>
  );
}

const MULT: [string, string][] = [
  ['di-', '2 grupos iguales'],
  ['tri-', '3 grupos iguales'],
  ['tetra-', '4 grupos iguales'],
  ['penta-', '5 grupos iguales']
];

export function Guide({ onBack }: { onBack: () => void }) {
  return (
    <div className="iontable guide">
      <header className="tablehead">
        <button type="button" className="btn ghost" onClick={onBack}>← Volver</button>
        <h1>Guía de nomenclatura</h1>
      </header>
      <p className="lead">Las reglas que usa la app para nombrar alcanos, cicloalcanos, alquenos y cicloalquenos. Al escribir, no importan las mayúsculas, las tildes ni los guiones.</p>

      <section className="panel">
        <h2>Reglas por familia</h2>
        <div className="rulegrid">
          {CAT_IDS.filter(id => id !== 'all').map(id => (
            <article key={id} className="rulecard">
              <h3>{CAT_INFO[id].name}</h3>
              <ul>{RULES[id].map(r => <li key={r}>{r}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Cadena principal: prefijos</h2>
        <p className="hint">El número de carbonos elige el prefijo; el doble enlace cambia la terminación -ano por -eno.</p>
        <div className="tablewrap">
          <table className="stemtable">
            <thead>
              <tr><th>C</th><th>Prefijo</th><th>Alcano</th><th>Alqueno</th></tr>
            </thead>
            <tbody>
              {STEMS.map(([n, pre, ano, eno]) => (
                <tr key={n}><td>{n}</td><td className="mono">{pre}</td><td className="mono">{ano}</td><td className="mono">{eno}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Sustituyentes frecuentes</h2>
        <p className="hint">Los extremos y vértices de las líneas representan átomos de carbono; los hidrógenos unidos a ellos se omiten. La letra R representa el resto de la molécula al que se une el sustituyente.</p>
        <div className="sub-grid">
          {SUBS.map(({ name, formula, note }) => (
            <article key={name} className="sub-card">
              <SubstituentDiagram name={name} />
              <div className="sub-card-info">
                <h3>{name}</h3>
                <p className="sub-formula">{formula}</p>
                <small>{note}</small>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Multiplicadores y orden alfabético</h2>
        <div className="rulegrid">
          {MULT.map(([p, d]) => (
            <div key={p} className="rulecard">
              <h3 className="mono">{p}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <p className="hint">Los prefijos di-, tri- y tetra- no cuentan para ordenar alfabéticamente: bromo va antes que etil, y etil antes que metil.</p>
      </section>

      <section className="panel">
        <h2>Geometría: cis/trans y E/Z</h2>
        <p>En un doble enlace, si cada carbono tiene dos grupos distintos hay geometría:</p>
        <ul className="guide-list">
          <li><b>cis</b> o <b>(Z)</b>: los grupos de mayor prioridad están al mismo lado.</li>
          <li><b>trans</b> o <b>(E)</b>: los grupos de mayor prioridad están en lados opuestos.</li>
          <li>La prioridad se asigna por número atómico del átomo unido al doble enlace (un halógeno gana a un carbono, y un carbono gana al hidrógeno).</li>
        </ul>
        <p className="hint">La app acepta cis/trans cuando ambos carbonos llevan un hidrógeno, y E/Z cuando la prioridad no coincide con el hidrógeno.</p>
      </section>
    </div>
  );
}
