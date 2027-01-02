import { CAT_INFO, KINDS, LEVEL_INFO } from '../constants';
import type { Stats } from '../lib';

interface Props { stats: Stats; onBack: () => void }

const pct = (n: number, total: number) => total ? Math.round(n / total * 100) : 0;
const Bar = ({ value, total, label }: { value: number; total: number; label: string }) => (
  <div className="statbar">
    <div className="statbarhead"><span>{label}</span><b>{value}</b></div>
    <div className="abar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={value}>
      <i style={{ width: `${pct(value, total)}%` }} />
    </div>
  </div>
);

export function Statistics({ stats, onBack }: Props) {
  const accuracy = pct(stats.correct, stats.answered);
  const cats = (['0', '1', '2', '3'] as const);
  const levels = (['0', '1', '2'] as const);
  const kinds = (['write', 'name', 'structure'] as const);
  const kindLabels = { write: KINDS[0].name, name: KINDS[1].name, structure: KINDS[2].name };
  return (
    <div className="iontable stats-page">
      <header className="tablehead">
        <button type="button" className="btn ghost" onClick={onBack}>← Volver</button>
        <h1>Mi aprendizaje</h1>
      </header>
      <p className="lead">Un resumen de tu actividad en este dispositivo. Las estadísticas se actualizan después de cada respuesta.</p>
      <section className="panel">
        <h2>Resumen general</h2>
        <div className="grid4">
          <div className="stat"><small>Preguntas respondidas</small><b>{stats.answered}</b></div>
          <div className="stat"><small>Aciertos</small><b>{stats.correct}</b></div>
          <div className="stat"><small>Precisión global</small><b>{accuracy}%</b></div>
          <div className="stat"><small>Partidas</small><b>{stats.games}</b></div>
        </div>
        <p className="note">La precisión global se calcula como aciertos ÷ preguntas respondidas. Las preguntas incorrectas también se incluyen en el total.</p>
      </section>
      <section className="panel">
        <h2>Aciertos por categoría</h2>
        <p className="hint">Cantidad de respuestas correctas registradas en cada tema.</p>
        <div className="stats-bars">{cats.map(id => <Bar key={id} label={CAT_INFO[id].short} value={stats.byCat[id]} total={stats.correct} />)}</div>
      </section>
      <section className="panel">
        <h2>Aciertos por nivel</h2>
        <div className="stats-bars">{levels.map(id => <Bar key={id} label={LEVEL_INFO[id].name} value={stats.byLevel[id]} total={stats.correct} />)}</div>
      </section>
      <section className="panel">
        <h2>Aciertos por tipo de pregunta</h2>
        <div className="stats-bars">{kinds.map(id => <Bar key={id} label={kindLabels[id]} value={stats.byKind[id]} total={stats.correct} />)}</div>
      </section>
      <section className="panel">
        <h2>Hábitos de práctica</h2>
        <div className="grid4">
          <div className="stat"><small>Aciertos sin pistas</small><b>{stats.noHintCorrect}</b></div>
          <div className="stat"><small>Respuestas rápidas (&lt;5 s)</small><b>{stats.fastCorrect}</b></div>
          <div className="stat"><small>Mejor racha</small><b>{stats.bestStreak}</b></div>
          <div className="stat"><small>Errores corregidos</small><b>{stats.reviewFixed}</b></div>
        </div>
      </section>
    </div>
  );
}
