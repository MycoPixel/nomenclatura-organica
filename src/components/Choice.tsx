import type { ReactNode } from 'react';

interface Props {
  selected: boolean;
  radio?: boolean;
  n?: ReactNode;
  title: string;
  desc?: string;
  onClick: () => void;
}

export function Choice({ selected, radio, n, title, desc, onClick }: Props) {
  const aria = radio ? { role: 'radio', 'aria-checked': selected } : { 'aria-pressed': selected };
  return (
    <button type="button" className={`choice${n == null ? ' no-n' : ''}`} onClick={onClick} {...aria}>
      {n != null && <span className="n">{n}</span>}
      <span className="t">{title}</span>
      {desc && <span className="d">{desc}</span>}
    </button>
  );
}
