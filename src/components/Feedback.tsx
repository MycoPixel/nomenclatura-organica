import type { RefObject } from 'react';
import { CAT_INFO, KINDS } from '../constants';
import type { CatId } from '../lib';
import { diagnose } from '../lib';
import type { ExplainStep, Question } from '../lib';
import type { Last } from '../hooks/useGame';
import { Molecule } from './Mol';

interface Props {
  q: Question;
  last: Last;
  steps: ExplainStep[];
  step: number;
  onStep: (i: number) => void;
  isLast: boolean;
  nextRef: RefObject<HTMLButtonElement | null>;
  onNext: () => void;
  skeletal: boolean;
}

export function Feedback({ q, last, steps, step, onStep, isLast, nextRef, onNext, skeletal }: Props) {
  const { pts, d } = last;
  const kind = q.item.kind;
  const active = steps[Math.min(step, steps.length - 1)];
  let title = last.full ? 'Correcto' : 'Incorrecto';
  let note: string | null = null;
  if (!last.full && kind === 0 && d.val) note = diagnose(d.val, q.q.named);
  const chosenWrong = !last.full && (kind === 1 || kind === 2) && d.sel !== undefined ? q.opts[d.sel] : undefined;
  if (!last.full && chosenWrong && kind === 1) note = `Elegiste «${chosenWrong.named.name}».`;
  return (
    <>
      <div className={`fb ${last.full ? 'ok' : 'bad'}`} role="status">
        <h3>{title}</h3>
        {note && <p>{note}</p>}
        <div className="pts">
          <b>+{pts.total}</b>
          {last.frac > 0 && (
            <>
              <span>base {pts.base}</span>
              {pts.speed > 0 && <span>rapidez +{pts.speed}</span>}
              {pts.streakB > 0 && <span>racha +{pts.streakB}</span>}
              <span>nivel ×{pts.mult}</span>
            </>
          )}
        </div>
        {!last.full && kind === 0 && d.val ? <p>Tu respuesta: <b>{d.val}</b></p> : null}
        {!last.full && kind === 1 && chosenWrong ? <p>Tu respuesta: <b>{chosenWrong.named.name}</b></p> : null}
        <p className="right-ans">
          {kind === 2 ? 'Estructura correcta: ' : 'Respuesta correcta: '}
          <b>{q.q.named.name}</b>
        </p>
        <div className="why">
          <div className="steps-nav" role="group" aria-label="Pasos de la explicación">
            {steps.map((s, i) => (
              <button key={s.title} type="button" className="choice" aria-pressed={i === step} onClick={() => onStep(i)}>
                <span className="t">{i + 1}. {s.title}</span>
              </button>
            ))}
          </div>
          {kind === 2 && <Molecule q={q.q} skeletal={skeletal} step={active.molStep} />}
          <p>{active.text}</p>
          <p className="right-ans">
            {KINDS[kind].short} · {CAT_INFO[String(q.item.cat) as CatId].short}
          </p>
        </div>
      </div>
      <button type="button" className="btn primary big" ref={nextRef} onClick={onNext}>
        {isLast ? 'Ver resultados' : 'Siguiente'}
      </button>
    </>
  );
}
