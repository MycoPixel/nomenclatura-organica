import { CAT_INFO, KINDS, MODES } from '../constants';
import type { CatId } from '../lib';
import type { Run } from '../hooks/useGame';
import { Molecule } from './Mol';

interface Props {
  run: Run;
  onAgain: () => void;
  onMenu: () => void;
}

export function Results({ run, onAgain, onMenu }: Props) {
  const acc = run.answered ? Math.round((run.correct / run.answered) * 100) : 0;
  const avg = run.answered ? (run.sumTime / run.answered).toFixed(1) : '0.0';
  const title = run.review ? 'Repaso de errores' : run.challenge ? `Desafío ${run.seed}` : MODES[run.mode].name;
  return (
    <div className="results">
      <section className="panel">
        <p className="ask">{title}</p>
        <div className="bigscore">{run.score}</div>
        {run.newRecord && <span className="newrec">Nuevo récord</span>}
        <div className="grid4">
          <div className="stat"><small>Aciertos</small><b>{run.correct}/{run.answered}</b></div>
          <div className="stat"><small>Precisión</small><b>{acc}%</b></div>
          <div className="stat"><small>Mejor racha</small><b>×{run.bestStreak}</b></div>
          <div className="stat"><small>Tiempo medio</small><b>{avg} s</b></div>
        </div>
      </section>
      {run.misses.length ? (
        <section className="panel miss">
          <h2>Para repasar</h2>
          <ul>
            {run.misses.map(q => (
              <li key={q.key}>
                <div className="missmol"><Molecule q={q.q} skeletal={run.cfg.skeletal} /></div>
                <div>
                  <span className="n"><b>{q.q.named.name}</b></span>
                  <span className="n">{KINDS[q.item.kind].short} · {CAT_INFO[String(q.item.cat) as CatId].short}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="panel"><h2>Sin errores en esta partida</h2></section>
      )}
      <div className="actions">
        <button className="btn primary big" type="button" onClick={onAgain}>Jugar de nuevo</button>
        <button className="btn big" type="button" onClick={onMenu}>Volver al inicio</button>
      </div>
    </div>
  );
}
