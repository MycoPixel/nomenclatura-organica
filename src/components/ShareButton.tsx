import { useState } from 'react';

interface Props {
  label: string;
  /** texto o enlace a compartir, calculado al tocar */
  getText: () => string;
  className?: string;
  /** ayuda que se muestra mientras no hay mensaje */
  hint?: string;
}

/** Usa el menú de compartir del teléfono; si no hay, copia al portapapeles */
export function ShareButton({ label, getText, className = 'btn', hint = '' }: Props) {
  const [msg, setMsg] = useState('');
  const [manual, setManual] = useState('');

  const share = async () => {
    const text = getText();
    setMsg('');
    setManual('');
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setMsg('Copiado. Pégalo donde quieras enviarlo.');
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      setManual(text);
      setMsg('No se pudo copiar solo: selecciona el texto y cópialo.');
    }
  };

  return (
    <div className="share">
      <button type="button" className={className} onClick={share}>{label}</button>
      <p className="hint" role="status">{msg}</p>
      {!msg && hint && <p className="hint">{hint}</p>}
      {manual && <textarea className="code" readOnly rows={4} aria-label="Texto para compartir" value={manual} onFocus={e => e.currentTarget.select()} />}
    </div>
  );
}
