import { useEffect, useRef, useState } from 'react';
import { CAT_INFO, KINDS, LEVEL_INFO, RULES, SCORE_RULES } from '../constants';
import type { CatId, LevelId } from '../lib';
import { explain, speedBonus } from '../lib';
import { isLastQuestion } from '../hooks/useGame';
import type { Run } from '../hooks/useGame';
import { Actions } from './Hint';
import { AnswerChoices } from './AnswerChoices';
import { AnswerText } from './AnswerText';
import { Feedback } from './Feedback';
import { Hud } from './Hud';
import { Molecule } from './Mol';

function SpeedTag({ qStart }: { qStart: number }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force(x => x + 1), 250);
    return () => clearInterval(id);
  }, []);
  return <span className="tag speed">rapidez +{speedBonus((performance.now() - qStart) / 1000)}</span>;
}

interface Props {
  run: Run;
  onSubmit: (a: { sel?: number; val?: string }) => void;
  onNext: () => void;
  onHint: () => void;
  onTick: (dt: number) => void;
  onQuit: () => void;
}

export function Game({ run, onSubmit, onNext, onHint, onTick, onQuit }: Props) {
  const { q } = run;
  const ask = run.phase === 'ask';
  const nextRef = useRef<HTMLButtonElement>(null);
  const [desktop] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 960px)').matches);
  const [step, setStep] = useState(0);

  // Cuenta atrás (Contrarreloj) mientras se espera una respuesta
  useEffect(() => {
    if (!ask || run.mode !== 'time' || run.done) return;
    let last = performance.now();
    const id = setInterval(() => {
      const t = performance.now();
      onTick((t - last) / 1000);
      last = t;
    }, 250);
    return () => clearInterval(id);
  }, [ask, run.mode, run.done, run.qn, onTick]);

  useEffect(() => {
    setStep(0);
    window.scrollTo({ top: 0 });
  }, [run.qn, run.phase]);
  useEffect(() => {
    if (!ask) nextRef.current?.focus({ preventScroll: true });
  }, [ask]);

  // Atajos: Enter avanza tras responder; 1-4 eligen alternativa
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (e.repeat || typing) return;
      const onButton = !!t?.closest('button');
      if (e.key === 'Enter' && !ask && !onButton) {
        e.preventDefault();
        onNext();
      } else if (ask && q.opts.length > 0 && /^[1-4]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (i < q.opts.length) onSubmit({ sel: i });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ask, q, onNext, onSubmit]);

  const kind = q.item.kind;
  const last = run.last;
  const all = explain(q.q.named, q.q.mol.spec);
  const activeStep = all[Math.min(step, all.length - 1)];
  const molStep = ask ? run.hints : activeStep.molStep;
  const rules = RULES[String(q.item.cat)] ?? RULES.all;
  const cat = CAT_INFO[String(q.item.cat) as CatId];
  const lvl = LEVEL_INFO[String(q.item.lvl) as LevelId];

  return (
    <div className="game">
      <Hud run={run} />
      <section className="card">
        <div className="tags">
          <span className="tag">{KINDS[kind].name}</span>
          <span className="tag nom">{cat.name}</span>
          <span className="tag">{lvl.name}</span>
          {run.challenge && <span className="tag">Desafío {run.seed}</span>}
          {ask && run.mode !== 'practice' && <SpeedTag qStart={run.qStart} />}
        </div>

        {kind === 0 && <p className="ask">Escribe el nombre IUPAC de este compuesto:</p>}
        {kind === 1 && <p className="ask">¿Cuál es el nombre de este compuesto?</p>}
        {kind === 2 && (
          <>
            <p className="ask">Elige la estructura que corresponde a este nombre:</p>
            <div className="namebig">{q.q.named.name}</div>
          </>
        )}

        {kind !== 2 && <Molecule q={q.q} skeletal={run.cfg.skeletal} step={molStep} />}

        {ask && run.hints > 0 && (
          <div className="hintbox">
            {kind === 2 ? (
              <>
                <p>{all[0].text}</p>
                {run.hints > 1 && <p>{all[2].text}</p>}
              </>
            ) : (
              <p>{run.hints > 1 ? 'Se muestran la cadena principal y su numeración.' : 'Se destaca la cadena principal.'}</p>
            )}
          </div>
        )}

        {kind === 0 && (
          <AnswerText
            key={`${run.qn}-${ask ? 'ask' : 'fb'}`}
            q={q}
            locked={!ask}
            initial={last?.d.val ?? ''}
            hints={run.hints}
            onHint={onHint}
            onSubmit={val => onSubmit({ val })}
          />
        )}
        {kind !== 0 && (
          <>
            <AnswerChoices
              q={q}
              locked={!ask}
              selected={last?.d.sel}
              skeletal={run.cfg.skeletal}
              onPick={i => onSubmit({ sel: i })}
            />
            {ask && <Actions hints={run.hints} onHint={onHint} />}
          </>
        )}

        {!ask && last && (
          <Feedback
            q={q}
            last={last}
            steps={all}
            step={Math.min(step, all.length - 1)}
            onStep={setStep}
            isLast={isLastQuestion(run)}
            nextRef={nextRef}
            onNext={onNext}
            skeletal={run.cfg.skeletal}
          />
        )}
      </section>

      <aside className="side">
        <details className="panel" open={desktop}>
          <summary>Reglas rápidas · {cat.short}</summary>
          <ul>{rules.map(r => <li key={r}>{r}</li>)}</ul>
        </details>
        <details className="panel" open={desktop}>
          <summary>Cómo se puntúa</summary>
          <ul>{SCORE_RULES.map(r => <li key={r}>{r}</li>)}</ul>
        </details>
        <button type="button" className="btn ghost" onClick={onQuit}>Salir al inicio</button>
      </aside>
    </div>
  );
}
