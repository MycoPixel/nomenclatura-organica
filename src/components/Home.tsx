import { CAT_IDS, CAT_INFO, KIND_IDS, KINDS, LEVEL_IDS, LEVEL_INFO, MODE_IDS, MODES } from '../constants';
import { toQ } from '../lib';
import type { Config, Spec, ThemeId } from '../lib';
import type { Sub } from '../lib/chem';
import { Choice } from './Choice';
import { Molecule } from './Mol';
import { ShareButton } from './ShareButton';
import { ThemePicker } from './ThemePicker';

/** Ejemplo fijo del menú: 2-metilpentano */
const EXAMPLE_SPEC: Spec = { ring: false, n: 5, db: -1, subs: [[3, 'metil']] };
const EXAMPLE = toQ(EXAMPLE_SPEC);

function ExampleCard() {
  if (!EXAMPLE) return null;
  return (
    <section className="example" aria-label="Ejemplo de nomenclatura">
      <div className="exmol">
        <Molecule q={EXAMPLE} skeletal />
      </div>
      <div className="res">{EXAMPLE.named.name}</div>
      <small>Cadena principal: pentano (5 carbonos) · sustituyente: metil en C2</small>
    </section>
  );
}

const SUBS: { id: Sub; formula: string; label: string }[] = [
  { id: 'metil', formula: '—CH₃', label: 'Metil' },
  { id: 'etil', formula: '—CH₂CH₃', label: 'Etil' },
  { id: 'n-propil', formula: '—CH₂CH₂CH₃', label: 'n-propil' },
  { id: 'isopropil', formula: '—CH(CH₃)₂', label: 'Isopropil' },
  { id: 'sec-butil', formula: '—CH(CH₃)CH₂CH₃', label: 'sec-butil' },
  { id: 'isobutil', formula: '—CH₂CH(CH₃)₂', label: 'Isobutil' },
  { id: 'ter-butil', formula: '—C(CH₃)₃', label: 'ter-butil' },
  { id: 'fluoro', formula: '—F', label: 'Fluoro' },
  { id: 'cloro', formula: '—Cl', label: 'Cloro' },
  { id: 'bromo', formula: '—Br', label: 'Bromo' },
  { id: 'yodo', formula: '—I', label: 'Yodo' }
];
const toggleSub = (list: Sub[], sub: Sub): Sub[] => list.includes(sub) ? (list.length > 1 ? list.filter(x => x !== sub) : list) : [...list, sub];

const toggleKind = (list: number[], k: number): number[] =>
  list.includes(k) ? (list.length > 1 ? list.filter(x => x !== k) : list) : [...list, k].sort();

interface Props {
  cfg: Config;
  onCfg: (c: Config) => void;
  best: Record<string, number>;
  errCount: number;
  onStart: () => void;
  onReview: () => void;
  onNav: (view: 'guide' | 'ach' | 'backup' | 'stats') => void;
  /** texto corto junto a «Logros», ej. «3/29»; vacío si están desactivados */
  achLabel: string;
  theme: ThemeId;
  onTheme: (id: ThemeId) => void;
  getShareText: () => string;
}

export function Home({ cfg, onCfg, best, errCount, onStart, onReview, onNav, achLabel, theme, onTheme, getShareText }: Props) {
  const rec = (m: string) => <b>{best[m] ?? '—'}</b>;
  return (
    <div className="home">
      <div className="hero">
        <p className="eyebrow">Nomenclatura orgánica · Alcanos, cicloalcanos, alquenos y cicloalquenos</p>
        <h1>Nomenclatura orgánica</h1>
        <p className="lead">Aprende a nombrar y reconocer compuestos orgánicos paso a paso: cadena principal, numeración, sustituyentes y geometría.</p>
        <ExampleCard />
        <p className="records">Récords · Clásico {rec('classic')} · Contrarreloj {rec('time')} · Supervivencia {rec('survival')}</p>
        <div className="actions">
          <button className="btn primary big" type="button" onClick={onStart}>Jugar</button>
          {errCount > 0 && <button className="btn big" type="button" onClick={onReview}>Repasar errores ({errCount})</button>}
        </div>
        <div className="links">
          <button className="btn ghost" type="button" onClick={() => onNav('guide')}>Guía de nomenclatura</button>
          <button className="btn ghost" type="button" onClick={() => onNav('ach')}>Logros{achLabel ? ` ${achLabel}` : ''}</button>
          <button className="btn ghost" type="button" onClick={() => onNav('stats')}>Mi aprendizaje</button>
          <button className="btn ghost" type="button" onClick={() => onNav('backup')}>Copia de progreso</button>
        </div>
        <ShareButton
          label="Crear desafío del curso"
          className="btn ghost"
          getText={getShareText}
          hint="Copia un enlace con 10 preguntas fijas para compartir con tu curso."
        />
      </div>

      <div className="opts">
        <section className="panel">
          <h2>Categoría</h2>
          <div className="choices" role="radiogroup" aria-label="Categoría">
            {CAT_IDS.map(id => (
              <Choice
                key={id}
                radio
                title={CAT_INFO[id].name}
                desc={CAT_INFO[id].desc}
                selected={cfg.cat === id}
                onClick={() => onCfg({ ...cfg, cat: id })}
              />
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Nivel</h2>
          <div className="choices" role="radiogroup" aria-label="Nivel">
            {LEVEL_IDS.map(id => (
              <Choice
                key={id}
                radio
                title={LEVEL_INFO[id].name}
                desc={LEVEL_INFO[id].desc}
                selected={cfg.level === id}
                onClick={() => onCfg({ ...cfg, level: id })}
              />
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Modo</h2>
          <div className="choices" role="radiogroup" aria-label="Modo">
            {MODE_IDS.map(m => (
              <Choice
                key={m}
                radio
                title={MODES[m].name}
                desc={MODES[m].desc}
                selected={cfg.mode === m}
                onClick={() => onCfg({ ...cfg, mode: m })}
              />
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Tipos de pregunta</h2>
          <p className="hint">Deja al menos uno activo.</p>
          <div className="choices">
            {KIND_IDS.map(k => (
              <Choice
                key={k}
                title={KINDS[k].name}
                desc={KINDS[k].desc}
                selected={cfg.kinds.includes(k)}
                onClick={() => onCfg({ ...cfg, kinds: toggleKind(cfg.kinds, k) })}
              />
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Sustituyentes para estudiar</h2>
          <p className="hint">Selecciona los grupos que pueden aparecer en las preguntas. Puedes adaptar esta lista al temario de cada curso.</p>
          <div className="choices">
            {SUBS.map(sub => (
              <Choice
                key={sub.id}
                title={sub.label}
                desc={sub.formula}
                selected={cfg.substituents.includes(sub.id)}
                onClick={() => onCfg({ ...cfg, substituents: toggleSub(cfg.substituents, sub.id) })}
              />
            ))}
          </div>
          <div className="row-actions">
            <button className="btn ghost" type="button" onClick={() => onCfg({ ...cfg, substituents: SUBS.map(x => x.id) })}>Seleccionar todos</button>
            <button className="btn ghost" type="button" onClick={() => onCfg({ ...cfg, substituents: ['metil', 'etil', 'isopropil', 'fluoro', 'cloro', 'bromo', 'yodo'] })}>Restablecer básicos</button>
          </div>
        </section>

        <section className="panel">
          <h2>Estructura</h2>
          <p className="hint">Cómo se dibujan las moléculas.</p>
          <div className="seg" role="radiogroup" aria-label="Forma de dibujar la estructura">
            <Choice radio title="Fórmula condensada" selected={!cfg.skeletal} onClick={() => onCfg({ ...cfg, skeletal: false })} />
            <Choice radio title="Esqueleto" selected={cfg.skeletal} onClick={() => onCfg({ ...cfg, skeletal: true })} />
          </div>
        </section>

        <ThemePicker theme={theme} onTheme={onTheme} />
      </div>
    </div>
  );
}
