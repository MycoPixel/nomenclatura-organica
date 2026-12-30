import type { Named, Spec } from './chem';

export interface ExplainStep {
  title: string;
  text: string;
  /** paso visual que debe mostrar <Molecule> (0 sin ayudas, 1 cadena, 2 numeración, 3 sustituyentes, 4 prioridades) */
  molStep: number;
}

/** Explicación paso a paso del nombre IUPAC */
export function explain(x: Named, spec: Spec): ExplainStep[] {
  const { ring, db } = spec;
  const ene = db >= 0;
  const len = x.path.length;
  const locs = x.groups.map(g => g.loc).sort((a, b) => a - b);
  const other = locs
    .map(l => (!ring ? len + 1 - l : ene ? (l <= 2 ? 3 - l : len + 3 - l) : l === 1 ? 1 : len + 2 - l))
    .sort((a, b) => a - b);
  const why = ene
    ? 'El doble enlace manda: recibe el número más bajo y, si hay empate, deciden los sustituyentes.'
    : 'Los sustituyentes reciben el conjunto de números más bajo; en empate, parte el primero en orden alfabético.';
  const compare = locs.length && other.join() !== locs.join()
    ? ` Aquí quedan en ${locs.join(',')}; en el sentido contrario quedarían en ${other.join(',')}.`
    : '';
  const list: ExplainStep[] = [
    {
      title: ring ? 'Anillo principal' : 'Cadena principal',
      text: `${ring ? 'El anillo' : 'La cadena más larga' + (ene ? ' que contiene el doble enlace' : '')} tiene ${len} carbonos: ${x.parent}.${x.tie ? ' Entre las cadenas de igual largo se elige la que tiene más sustituyentes.' : ''}`,
      molStep: 1
    },
    { title: 'Numeración', text: why + compare, molStep: 2 },
    {
      title: 'Sustituyentes',
      text: x.groups.length
        ? x.groups.map(g => `${g.name} en C${g.loc}`).join('; ') + '.'
        : 'No hay sustituyentes.',
      molStep: 3
    }
  ];
  const st = x.stereo;
  if (st?.req) {
    list.push({
      title: 'Geometría',
      text: `Prioridad por número atómico. C${x.path.indexOf(st.a) + 1}: ${st.text[0]}. C${x.path.indexOf(st.b) + 1}: ${st.text[1]}. Los grupos de mayor prioridad (encerrados) están ${st.z ? 'al mismo lado: Z' : 'en lados opuestos: E'}${st.dis ? `, es decir, ${st.tag}` : ''}.`,
      molStep: 4
    });
  }
  list.push({
    title: 'Nombre',
    text: `En orden alfabético (di- y tri- no cuentan), más la base: ${x.name}.`,
    molStep: 0
  });
  return list;
}
