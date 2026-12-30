import { MAX_HINTS } from '../constants';

interface ActionsProps {
  hints: number;
  onHint: () => void;
  /** 'submit' dentro de un formulario, { onCheck } como botón, o ninguno */
  check?: 'submit' | { onCheck: () => void };
}

export function Actions({ hints, onHint, check }: ActionsProps) {
  return (
    <div className="row-actions">
      <button type="button" className="btn ghost" onClick={onHint} disabled={hints >= MAX_HINTS}>
        {hints === 0 ? 'Pista (−30)' : hints === 1 ? 'Otra pista (−30)' : 'Sin más pistas'}
      </button>
      {check === 'submit' && (
        <button type="submit" className="btn primary">
          Comprobar
        </button>
      )}
      {check && check !== 'submit' && (
        <button type="button" className="btn primary" onClick={check.onCheck}>
          Comprobar
        </button>
      )}
    </div>
  );
}
