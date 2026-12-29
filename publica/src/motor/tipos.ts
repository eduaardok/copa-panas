export type FormatoCruce = 'unico' | 'ida_vuelta';
export type Criterio = 'directo' | 'dg' | 'gf' | 'victorias';

export interface Partido {
  id: string;
  localId: string;
  visitanteId: string;
  golesLocal: number | null;
  golesVisitante: number | null;
  jugado: boolean;
}
export interface PartidoGrupo extends Partido {
  grupoId: string;
  jornada: number;
}
export interface PartidoEliminacion extends Partido {
  cruceId: string;
  ronda: number;
  leg: 1 | 2;
  ganadorId: string | null;
  desempateGanadorId: string | null;
  desempateTipo: 'penales' | 'manual' | null;
}
export interface Grupo { id: string; nombre: string; jugadoresIds: string[] }
/** visitanteId null = pase directo */
export interface Cruce { id: string; ronda: number; posicion: number; localId: string; visitanteId: string | null }
export interface Emparejamiento { localId: string | null; visitanteId: string | null }

export interface ReglasTabla { puntos: { victoria: number; empate: number; derrota: number }; desempates: Criterio[] }
export interface ReglasCuadro { eliminacion: FormatoCruce; final: 'heredar' | FormatoCruce }

export interface Posicion {
  id: string; pj: number; pg: number; pe: number; pp: number; gf: number; gc: number; dg: number; pts: number;
}
export interface Clasificado extends Posicion { grupoId: string; grupoNombre: string; puesto: number }
