import { LETTERS } from '../constants';
import { norm } from '../lib';
import type { Question } from '../lib';
import { Molecule } from './Mol';

interface Props {
  q: Question;
  locked: boolean;
  selected?: number;
  skeletal: boolean;
  onPick: (i: number) => void;
}

export function AnswerChoices({ q, locked, selected, skeletal, onPick }: Props) {
  const kind = q.item.kind;
  return (
    <div className={`mc${kind === 2 ? ' struct' : ''}`} role="group" aria-label="Alternativas">
      {q.opts.map((o, i) => {
        const correct = norm(o.named.name) === norm(q.q.named.name);
        let cls = kind === 1 ? ' name' : '';
        if (locked) {
          if (correct) cls += ' right';
          else if (selected === i) cls += ' wrong';
        }
        return (
          <button key={i} type="button" className={`choice${cls}`} disabled={locked} onClick={() => onPick(i)}>
            <span className="n">{LETTERS[i]}</span>
            <span className="t">{kind === 1 ? o.named.name : <Molecule q={o} skeletal={skeletal} />}</span>
          </button>
        );
      })}
    </div>
  );
}
