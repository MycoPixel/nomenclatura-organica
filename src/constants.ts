import type { CatId, LevelId, Mode } from './lib/types';

export const CAT_IDS: CatId[] = ['all', '0', '1', '2', '3'];
export const CAT_INFO: Record<CatId, { name: string; short: string; desc: string }> = {
  all: { name: 'Todas las categorías', short: 'Mixto', desc: 'Mezcla alcanos, cicloalcanos, alquenos y cicloalquenos' },
  '0': { name: 'Alcanos y haloalcanos', short: 'Alcanos', desc: 'Cadena saturada con metil, etil, cloro, bromo…' },
  '1': { name: 'Cicloalcanos', short: 'Cicloalcanos', desc: 'Anillo saturado con sustituyentes' },
  '2': { name: 'Alquenos', short: 'Alquenos', desc: 'Doble enlace en la cadena y geometría cis/trans o E/Z' },
  '3': { name: 'Cicloalquenos', short: 'Cicloalquenos', desc: 'Doble enlace dentro del anillo' }
};

export const LEVEL_IDS: LevelId[] = ['all', '0', '1', '2'];
export const LEVEL_INFO: Record<LevelId, { name: string; desc: string }> = {
  all: { name: 'Todos los niveles', desc: 'Mezcla básico, intermedio y avanzado' },
  '0': { name: 'Básico', desc: 'Un sustituyente y cadenas cortas' },
  '1': { name: 'Intermedio', desc: 'Dos sustituyentes y más halógenos' },
  '2': { name: 'Avanzado', desc: 'Ramificaciones y geometría cis/trans o E/Z' }
};

export const MODE_IDS: Mode[] = ['practice', 'classic', 'time', 'survival'];
export const MODES: Record<Mode, { name: string; desc: string }> = {
  practice: { name: 'Práctica', desc: '10 preguntas sin reloj ni récords' },
  classic: { name: 'Clásico', desc: '10 preguntas, con bono por rapidez' },
  time: { name: 'Contrarreloj', desc: '60 segundos, todas las que puedas' },
  survival: { name: 'Supervivencia', desc: '3 vidas, sigue hasta fallar la tercera' }
};

export const KIND_IDS = [0, 1, 2];
export const KINDS: Record<number, { name: string; short: string; desc: string }> = {
  0: { name: 'Escribir el nombre', short: 'Escribir', desc: 'Ves la estructura y escribes el nombre IUPAC' },
  1: { name: 'Elegir el nombre', short: 'Elegir nombre', desc: 'Ves la estructura y eliges entre cuatro nombres' },
  2: { name: 'Elegir la estructura', short: 'Elegir estructura', desc: 'Ves el nombre y eliges entre cuatro estructuras' }
};

export const LETTERS = ['A', 'B', 'C', 'D'];
export const MAX_HINTS = 2;

export const RULES: Record<string, string[]> = {
  all: [
    'La cadena o anillo principal es la base del nombre.',
    'Numera para dar los localizadores más bajos al doble enlace y a los sustituyentes.',
    'Ordena los sustituyentes alfabéticamente; di- y tri- no cuentan.'
  ],
  '0': [
    'La cadena más larga de carbonos es la principal.',
    'Numera desde el extremo que dé los localizadores más bajos a los sustituyentes.',
    'Halógenos (fluoro, cloro, bromo, yodo) y alquilos se citan como prefijos en orden alfabético.'
  ],
  '1': [
    'El anillo es la cadena principal y lleva el prefijo ciclo-.',
    'Numera el anillo para dar los localizadores más bajos a los sustituyentes.',
    'Con un solo sustituyente no hace falta localizador: metilciclohexano.'
  ],
  '2': [
    'La cadena principal debe contener el doble enlace.',
    'El doble enlace recibe el localizador más bajo; en empate deciden los sustituyentes.',
    'Terminación -eno; si hay geometría, usa cis/trans o (E)/(Z).'
  ],
  '3': [
    'El anillo con el doble enlace es la base cicloalqueno.',
    'El doble enlace ocupa las posiciones 1 y 2 del anillo.',
    'Numera para dar los localizadores más bajos a los sustituyentes.'
  ]
};

export const SCORE_RULES = [
  'Acierto: 100 puntos.',
  'Rapidez: hasta +50, baja con los segundos.',
  'Racha: +10 por cada acierto seguido (máx. +100).',
  'Pista: −30. Nivel: ×1, ×1.25 o ×1.5.',
  'Práctica: sin bono de rapidez ni récords.'
];
