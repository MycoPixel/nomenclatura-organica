import { useEffect, useRef, useState } from 'react';
import type { Question } from '../lib';
import { Actions } from './Hint';

interface Key {
  insert: string;
  label?: string;
  fn?: boolean;
}

/** Teclas de apoyo para escribir nombres orgánicos en el celular */
const KEYS: Key[] = [
  { insert: '-' },
  { insert: '1' },
  { insert: '2' },
  { insert: '3' },
  { insert: '4' },
  { insert: '5' },
  { insert: 'ciclo', fn: true },
  { insert: 'ano', fn: true },
  { insert: 'eno', fn: true },
  { insert: '(Z)-', fn: true },
  { insert: '(E)-', fn: true },
  { insert: 'cis-', fn: true },
  { insert: 'trans-', fn: true },
  { insert: 'metil', fn: true },
  { insert: 'etil', fn: true },
  { insert: 'cloro', fn: true },
  { insert: 'bromo', fn: true }
];

interface Props {
  q: Question;
  locked?: boolean;
  initial?: string;
  hints: number;
  onHint: () => void;
  onSubmit: (value: string) => void;
}

export function AnswerText({ q, locked = false, initial = '', hints, onHint, onSubmit }: Props) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  const placeholder = q.item.cat === 2 && q.item.lvl === 2 ? 'Nombre (con cis/trans o E/Z si corresponde)' : 'Escribe el nombre';

  useEffect(() => {
    if (!locked) ref.current?.focus({ preventScroll: true });
  }, [locked]);

  const edit = (from: number, to: number, text: string) => {
    const next = value.slice(0, from) + text + value.slice(to);
    setValue(next);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(from + text.length, from + text.length);
    });
  };
  const sel = () => {
    const el = ref.current;
    const s = el?.selectionStart ?? value.length;
    return [s, el?.selectionEnd ?? s] as const;
  };
  const insert = (text: string) => {
    const [s, e] = sel();
    edit(s, e, text);
  };
  const back = () => {
    const [s, e] = sel();
    if (s !== e) edit(s, e, '');
    else if (s > 0) edit(s - 1, s, '');
  };

  return (
    <form
      className="field"
      onSubmit={ev => {
        ev.preventDefault();
        if (!locked && value.trim()) onSubmit(value);
      }}
    >
      <label className="sr" htmlFor="ans">Nombre del compuesto</label>
      <input
        id="ans"
        ref={ref}
        type="text"
        inputMode="text"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        readOnly={locked}
        onChange={e => setValue(e.target.value)}
      />
      {!locked && (
        <>
          <div className="keys" aria-label="Teclas de ayuda">
            {KEYS.map(k => (
              <button key={k.insert} type="button" className={`key${k.fn ? ' fn' : ''}`} aria-label={`Insertar ${k.label ?? k.insert}`} onClick={() => insert(k.insert)}>
                {k.label ?? k.insert}
              </button>
            ))}
            <button type="button" className="key fn" aria-label="Borrar" onClick={back}>⌫</button>
          </div>
          <Actions hints={hints} onHint={onHint} check="submit" />
        </>
      )}
    </form>
  );
}
