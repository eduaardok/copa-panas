import { nuevoId } from './ids';
import type { Clasificado, Criterio, FormatoCruce, Grupo, Partido, PartidoGrupo, Posicion, ReglasTabla } from './tipos';

export const REGLAS_TABLA_BASE: ReglasTabla = {
  puntos: { victoria: 3, empate: 1, derrota: 0 },
  desempates: ['dg', 'gf', 'directo']
};

/**
 * Todos contra todos por jornadas (método del círculo): nadie juega dos veces
 * en la misma. Con cantidad impar, uno descansa por jornada.
 */
export function generarCalendario(grupos: Pick<Grupo, 'id' | 'jugadoresIds'>[], formato: FormatoCruce): PartidoGrupo[] {
  return grupos.flatMap(grupo => {
    const rueda: (string | null)[] = [...grupo.jugadoresIds];
    if (rueda.length % 2) rueda.push(null);
    const n = rueda.length;
    const ida: PartidoGrupo[] = [];
    for (let jornada = 1; jornada < n; jornada++) {
      for (let i = 0; i < n / 2; i++) {
        const a = rueda[i];
        const b = rueda[n - 1 - i];
        if (!a || !b) continue;
        // Alterna la localía del fijo para repartir partidos de local
        const [localId, visitanteId] = (i === 0 ? jornada % 2 === 0 : i % 2 === 1) ? [b, a] : [a, b];
        ida.push({ id: nuevoId(), grupoId: grupo.id, jornada, localId, visitanteId, golesLocal: null, golesVisitante: null, jugado: false });
      }
      rueda.splice(1, 0, rueda.pop()!);
    }
    if (formato === 'unico') return ida;
    const vuelta = ida.map(p => ({ ...p, id: nuevoId(), jornada: p.jornada + n - 1, localId: p.visitanteId, visitanteId: p.localId }));
    return [...ida, ...vuelta];
  });
}

function acumular(partidos: Partido[], ids: string[], reglas: ReglasTabla): Map<string, Posicion> {
  const tabla = new Map<string, Posicion>(ids.map(id => [id, { id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dg: 0, pts: 0 }]));
  const { victoria, empate, derrota } = reglas.puntos;
  for (const p of partidos) {
    const l = tabla.get(p.localId);
    const v = tabla.get(p.visitanteId);
    if (!p.jugado || !l || !v) continue;
    const gl = p.golesLocal ?? 0;
    const gv = p.golesVisitante ?? 0;
    for (const [s, favor, contra] of [[l, gl, gv], [v, gv, gl]] as const) {
      s.pj++; s.gf += favor; s.gc += contra; s.dg = s.gf - s.gc;
      if (favor > contra) { s.pg++; s.pts += victoria; }
      else if (favor === contra) { s.pe++; s.pts += empate; }
      else { s.pp++; s.pts += derrota; }
    }
  }
  return tabla;
}

type Valor = (s: Posicion) => number;
const VALORES: Record<Exclude<Criterio, 'directo'>, Valor> = { dg: s => s.dg, gf: s => s.gf, victorias: s => s.pg };

/** Separa una lista en bloques de igual valor, de mayor a menor, conservando el orden previo. */
function agrupar(lista: Posicion[], valor: Valor): Posicion[][] {
  const ordenada = [...lista].sort((a, b) => valor(b) - valor(a));
  const bloques: Posicion[][] = [];
  for (const s of ordenada) {
    const ultimo = bloques.at(-1);
    if (ultimo && valor(ultimo[0]!) === valor(s)) ultimo.push(s);
    else bloques.push([s]);
  }
  return bloques;
}

/**
 * Aplica los criterios en orden, cada uno solo a quienes siguen empatados.
 * 'directo' compara puntos, diferencia y goles entre los empatados.
 * Devuelve bloques: más de uno en un bloque significa empate total.
 */
function desempatar(empatados: Posicion[], criterios: Criterio[], partidos: Partido[], reglas: ReglasTabla): Posicion[][] {
  if (empatados.length < 2 || criterios.length === 0) return [empatados];
  const [criterio, ...resto] = criterios as [Criterio, ...Criterio[]];
  let bloques: Posicion[][];
  if (criterio === 'directo') {
    const ids = empatados.map(s => s.id);
    const mini = acumular(partidos, ids, reglas);
    const de = (f: Valor): Valor => s => f(mini.get(s.id)!);
    bloques = agrupar(empatados, de(m => m.pts))
      .flatMap(b => agrupar(b, de(m => m.dg)))
      .flatMap(b => agrupar(b, de(m => m.gf)));
  } else {
    bloques = agrupar(empatados, VALORES[criterio]);
  }
  return bloques.flatMap(b => desempatar(b, resto, partidos, reglas));
}

function bloquesDeTabla(partidos: Partido[], ids: string[], reglas: ReglasTabla): Posicion[][] {
  const jugados = partidos.filter(p => p.jugado);
  const tabla = [...acumular(jugados, ids, reglas).values()];
  return agrupar(tabla, s => s.pts).flatMap(b => desempatar(b, reglas.desempates, jugados, reglas));
}

export function calcularPosiciones(partidos: Partido[], jugadoresIds: string[], reglas: ReglasTabla = REGLAS_TABLA_BASE): Posicion[] {
  return bloquesDeTabla(partidos, jugadoresIds, reglas).flat();
}

/** Quienes comparten el primer lugar tras todos los criterios (uno solo si hay líder claro). */
export function lideres(partidos: Partido[], jugadoresIds: string[], reglas: ReglasTabla): string[] {
  return (bloquesDeTabla(partidos, jugadoresIds, reglas)[0] ?? []).map(s => s.id);
}

/** Clasificación general: puesto en el grupo y luego rendimiento por partido (los grupos pueden tener distinto tamaño). */
export function clasificacionGeneral(grupos: Grupo[], partidos: PartidoGrupo[], reglas: ReglasTabla): Clasificado[] {
  const promedio = (s: Posicion, v: number) => (s.pj ? v / s.pj : 0);
  return grupos
    .flatMap(g => calcularPosiciones(partidos.filter(p => p.grupoId === g.id), g.jugadoresIds, reglas)
      .map((s, puesto) => ({ ...s, grupoId: g.id, grupoNombre: g.nombre, puesto })))
    .sort((a, b) => a.puesto - b.puesto
      || promedio(b, b.pts) - promedio(a, a.pts)
      || promedio(b, b.dg) - promedio(a, a.dg)
      || promedio(b, b.gf) - promedio(a, a.gf));
}

/** Reparte en grupos cuyo tamaño difiere como máximo en uno, respetando las cabezas. */
export function repartirEnGrupos(ids: string[], numGrupos: number, cabezas: Record<number, string> = {}): string[][] {
  const grupos = Array.from({ length: numGrupos }, (_, g) => (cabezas[g] ? [cabezas[g]] : []));
  const fijos = new Set(Object.values(cabezas));
  for (const id of ids) {
    if (!fijos.has(id)) grupos.reduce((menor, g) => (g.length < menor.length ? g : menor)).push(id);
  }
  return grupos;
}

export function sugerirNumGrupos(total: number): number {
  return Math.max(1, Math.min(Math.floor(total / 2), Math.round(total / 4)));
}
