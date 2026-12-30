export type Mode = 'practice' | 'classic' | 'time' | 'survival';
export type CatId = 'all' | '0' | '1' | '2' | '3';
export type LevelId = 'all' | '0' | '1' | '2';

export interface Config {
  cat: CatId;
  level: LevelId;
  mode: Mode;
  /** Tipos de pregunta activos: 0 escribir, 1 elegir nombre, 2 elegir estructura */
  kinds: number[];
  /** Dibujar esqueleto en vez de fórmula condensada */
  skeletal: boolean;
}
