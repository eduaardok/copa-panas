import * as motor from '../motor';
import { VERSION, type Config, type Jugador, type Plantilla, type Torneo } from './esquema';

/* Operaciones sobre un torneo. Son puras: reciben un torneo y devuelven otro. */

const copiar = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export const nuevoJugador = (nombre = '', equipo = ''): Jugador => ({ id: motor.nuevoId(), nombre, equipo });

export function crearTorneo(plantilla: Plantilla, jugadores: Jugador[] = [], ahora = Date.now()): Torneo {
  const { estilo, conEquipos, equipos, config, nombre } = copiar(plantilla);
  return {
    version: VERSION, id: motor.nuevoId(), nombre, creado: ahora, actualizado: ahora, estilo, conEquipos, equipos, config,
    fase: 'preparacion', jugadores, grupos: [], partidosGrupos: [], clasificados: [], borradorCruces: [], cruces: [], partidosEliminacion: [], campeon: null
  };
}

/** Otro torneo con los mismos jugadores, reglas y colores. */
export function jugarDeNuevo(t: Torneo): Torneo {
  return { ...crearTorneo(aPlantilla(t)), jugadores: t.jugadores.map(j => nuevoJugador(j.nombre, j.equipo)) };
}

export function aPlantilla(t: Torneo): Plantilla {
  return { id: motor.nuevoId(), nombre: t.nombre || 'Mi plantilla', conEquipos: t.conEquipos, ...copiar({ equipos: t.equipos, estilo: t.estilo, config: t.config }) };
}

export const usaGrupos = (c: Config) => c.formato !== 'eliminacion';
export const usaCuadro = (c: Config) => c.formato !== 'liga';
export const letraGrupo = (i: number) => String.fromCharCode(65 + i);

// ── Preparación ──────────────────────────────────────────────

export function sortearEquipos(t: Torneo): Torneo {
  const bolsa = motor.mezclar(t.equipos.filter(e => e.trim()));
  if (bolsa.length === 0) return t;
  return { ...t, jugadores: t.jugadores.map((j, i) => ({ ...j, equipo: bolsa[i % bolsa.length]! })) };
}

export function sortearGrupos(t: Torneo, numGrupos: number, cabezas: Record<number, string> = {}): Torneo {
  const reparto = motor.repartirEnGrupos(motor.mezclar(t.jugadores.map(j => j.id)), numGrupos, cabezas);
  return { ...t, grupos: reparto.map((jugadoresIds, i) => ({ id: motor.nuevoId(), nombre: `Grupo ${letraGrupo(i)}`, jugadoresIds })) };
}

/** Quita de los grupos a quien ya no está; los nuevos quedan sin asignar. */
export function ajustarGrupos(t: Torneo): Torneo {
  const ids = new Set(t.jugadores.map(j => j.id));
  return { ...t, grupos: t.grupos.map(g => ({ ...g, jugadoresIds: g.jugadoresIds.filter(id => ids.has(id)) })) };
}

export function moverAGrupo(t: Torneo, jugadorId: string, grupoId: string | null): Torneo {
  return {
    ...t,
    grupos: t.grupos.map(g => {
      const resto = g.jugadoresIds.filter(id => id !== jugadorId);
      return { ...g, jugadoresIds: g.id === grupoId ? [...resto, jugadorId] : resto };
    })
  };
}

export function sinGrupo(t: Torneo): Jugador[] {
  const asignados = new Set(t.grupos.flatMap(g => g.jugadoresIds));
  return t.jugadores.filter(j => !asignados.has(j.id));
}

/** Motivo por el que todavía no se puede empezar, o null. */
export function faltaParaEmpezar(t: Torneo): string | null {
  if (t.jugadores.length < 2) return 'Agrega al menos 2 jugadores.';
  const vacios = t.jugadores.filter(j => !j.nombre.trim()).length;
  if (vacios) return vacios === 1 ? 'Hay 1 jugador sin nombre.' : `Hay ${vacios} jugadores sin nombre.`;
  const nombres = t.jugadores.map(j => j.nombre.trim().toLowerCase());
  const repetido = t.jugadores.find((j, i) => nombres.indexOf(j.nombre.trim().toLowerCase()) !== i);
  if (repetido) return `El nombre "${repetido.nombre.trim()}" está repetido.`;
  if (t.conEquipos) {
    const sin = t.jugadores.find(j => !j.equipo.trim());
    if (sin) return `Falta el equipo de ${sin.nombre.trim()}.`;
  }
  if (t.config.formato === 'grupos_eliminacion') {
    if (t.grupos.length === 0) return 'Sortea o arma los grupos.';
    const fuera = sinGrupo(t);
    if (fuera.length) return `Falta asignar a un grupo: ${fuera.slice(0, 3).map(j => j.nombre.trim()).join(', ')}${fuera.length > 3 ? ` y ${fuera.length - 3} más` : ''}.`;
    const chico = t.grupos.find(g => g.jugadoresIds.length < 2);
    if (chico) return `${chico.nombre} necesita al menos 2 jugadores.`;
  }
  return null;
}

export function empezar(t: Torneo): Torneo {
  if (t.fase !== 'preparacion' || faltaParaEmpezar(t)) return t;
  const jugadores = t.jugadores.map(j => ({ ...j, nombre: j.nombre.trim(), equipo: t.conEquipos ? j.equipo.trim() : '' }));
  if (t.config.formato === 'eliminacion') {
    return prepararCruces({ ...t, jugadores, grupos: [], fase: 'clasificados' }, motor.mezclar(jugadores.map(j => j.id)));
  }
  const grupos = t.config.formato === 'liga'
    ? [{ id: motor.nuevoId(), nombre: 'Liga', jugadoresIds: motor.mezclar(jugadores.map(j => j.id)) }]
    : t.grupos;
  return { ...t, jugadores, grupos, partidosGrupos: motor.generarCalendario(grupos, t.config.grupos), fase: 'grupos' };
}

// ── Grupos y liga ────────────────────────────────────────────

export interface Marcador { golesLocal: number | null; golesVisitante: number | null }
const conMarcador = <P extends motor.Partido>(p: P, m: Marcador): P =>
  ({ ...p, ...m, jugado: m.golesLocal !== null && m.golesVisitante !== null });

export const tablaDe = (t: Torneo, grupoId: string) => motor.calcularPosiciones(
  t.partidosGrupos.filter(p => p.grupoId === grupoId), t.grupos.find(g => g.id === grupoId)?.jugadoresIds ?? [], t.config);

export const general = (t: Torneo) => motor.clasificacionGeneral(t.grupos, t.partidosGrupos, t.config);
export const gruposCompletos = (t: Torneo) => t.partidosGrupos.length > 0 && t.partidosGrupos.every(p => p.jugado);

/** Líderes empatados en todo al terminar la liga: el organizador debe elegir. */
export function empatadosEnLiga(t: Torneo): string[] {
  if (t.config.formato !== 'liga' || !gruposCompletos(t)) return [];
  const l = motor.lideres(t.partidosGrupos, t.grupos[0]?.jugadoresIds ?? [], t.config);
  return l.length > 1 ? l : [];
}

function cerrarLiga(t: Torneo): Torneo {
  const l = gruposCompletos(t) ? motor.lideres(t.partidosGrupos, t.grupos[0]!.jugadoresIds, t.config) : [];
  const campeon = l.length === 1 ? l[0]! : t.campeon && l.includes(t.campeon) ? t.campeon : null;
  return { ...t, campeon, fase: campeon ? 'finalizado' : 'grupos' };
}

export function elegirCampeonLiga(t: Torneo, jugadorId: string): Torneo {
  return empatadosEnLiga(t).includes(jugadorId) ? { ...t, campeon: jugadorId, fase: 'finalizado' } : t;
}

export function anotarGrupo(t: Torneo, partidoId: string, m: Marcador): Torneo {
  const nuevo = { ...t, partidosGrupos: t.partidosGrupos.map(p => (p.id === partidoId ? conMarcador(p, m) : p)) };
  return t.config.formato === 'liga' ? cerrarLiga(nuevo) : nuevo;
}

/** true si el resultado altera la clasificación cuando la eliminación ya empezó. */
export function alteraClasificacion(t: Torneo, partidoId: string, m: Marcador): boolean {
  if (t.config.formato !== 'grupos_eliminacion' || t.fase === 'grupos' || t.fase === 'preparacion') return false;
  const orden = (x: Torneo) => general(x).map(s => s.id).join();
  return orden(t) !== orden(anotarGrupo(t, partidoId, m));
}

// ── Clasificados y cruces ────────────────────────────────────

/** Cuántos clasifican por defecto: la mayor potencia de dos que deje a alguien fuera, mínimo 2. */
export function sugerirClasificados(t: Torneo): number {
  const n = t.jugadores.length;
  let c = 2;
  while (c * 2 <= Math.max(2, Math.min(t.grupos.length * 2, n))) c *= 2;
  return Math.min(c, n);
}

export function prepararCruces(t: Torneo, clasificados: string[]): Torneo {
  return { ...t, clasificados, borradorCruces: clasificados.length >= 2 ? motor.proponerCruces(clasificados) : [] };
}

/** Quiénes pasarían con la tabla actual. La usan la llave y la marca en las posiciones. */
export function clasificarian(t: Torneo): string[] {
  const orden = general(t).map(s => s.id);
  return t.clasificados.length >= 2 ? orden.filter(id => t.clasificados.includes(id)) : orden.slice(0, sugerirClasificados(t));
}

/** Cierra los grupos, o vuelve atrás desde la eliminación, y propone los cruces. */
export function definirClasificados(t: Torneo): Torneo {
  const limpio: Torneo = { ...t, fase: 'clasificados', cruces: [], partidosEliminacion: [], campeon: null };
  if (t.config.formato === 'eliminacion') return prepararCruces(limpio, t.clasificados);
  return prepararCruces(limpio, clasificarian(t));
}

export function alternarClasificado(t: Torneo, jugadorId: string): Torneo {
  const elegidos = new Set(t.clasificados);
  if (!elegidos.delete(jugadorId)) elegidos.add(jugadorId);
  return prepararCruces(t, general(t).map(s => s.id).filter(id => elegidos.has(id)));
}

export const volverAGrupos = (t: Torneo): Torneo => ({ ...t, fase: 'grupos', borradorCruces: [] });

export function confirmarCruces(t: Torneo): Torneo {
  if (!motor.validarCruces(t.borradorCruces, t.clasificados).valido) return t;
  return aplicarCuadro({ ...t, borradorCruces: [] }, motor.iniciarCuadro(t.borradorCruces, t.config));
}

function aplicarCuadro(t: Torneo, c: motor.Cuadro): Torneo {
  return { ...t, cruces: c.cruces, partidosEliminacion: c.partidos, campeon: c.campeon, fase: c.campeon ? 'finalizado' : 'eliminacion' };
}

// ── Eliminación ──────────────────────────────────────────────

export interface Desempate { ganadorId: string; tipo: 'penales' | 'manual' }

/** Con este marcador el cruce queda completo y empatado: hay que elegir quién avanza. */
export function pideDesempate(t: Torneo, partidoId: string, m: Marcador): boolean {
  const p = t.partidosEliminacion.find(x => x.id === partidoId);
  if (!p) return false;
  const g = motor.global(motor.legsDe(t.partidosEliminacion, p.cruceId).map(l => (l.id === partidoId ? conMarcador(l, m) : l)));
  return g.completo && g.a === g.b;
}

/** Calcula el efecto de un resultado sin aplicarlo: `afectados` son los que se borrarían. */
export function anotarEliminacion(t: Torneo, partidoId: string, m: Marcador, d: Desempate | null): { torneo: Torneo; afectados: motor.PartidoEliminacion[]; pierdeCampeon: boolean } {
  const p = t.partidosEliminacion.find(x => x.id === partidoId)!;
  const ultimo = motor.legsDe(t.partidosEliminacion, p.cruceId).slice(-1)[0]!;
  const partidos = t.partidosEliminacion.map(x => {
    let y = x.id === partidoId ? conMarcador(x, m) : x;
    // El desempate vive en el último partido del cruce, aunque se edite la ida
    if (x.id === ultimo.id) y = { ...y, desempateGanadorId: d?.ganadorId ?? null, desempateTipo: d?.tipo ?? null };
    return y;
  });
  const c = motor.reconstruirCuadro(t.cruces, partidos, t.config);
  // Borrar el propio resultado no cuenta como daño a otros partidos
  return { torneo: aplicarCuadro(t, c), afectados: c.descartados.filter(x => x.id !== partidoId), pierdeCampeon: t.campeon !== null && c.campeon === null };
}

export const crucesPrimeraRonda = (t: Torneo) => t.cruces.filter(c => c.ronda === 0).length;
export const nombreDeRonda = (t: Torneo, ronda: number) => motor.nombreRonda(ronda, crucesPrimeraRonda(t));

// ── Consulta ─────────────────────────────────────────────────

export function avance(t: Torneo): { jugados: number; total: number } {
  const todos: motor.Partido[] = [...t.partidosGrupos, ...t.partidosEliminacion];
  return { jugados: todos.filter(p => p.jugado).length, total: todos.length };
}
export const FASES: Record<Torneo['fase'], string> = {
  preparacion: 'En preparación', grupos: 'En juego', clasificados: 'Armando la llave', eliminacion: 'Eliminación', finalizado: 'Terminado'
};

/** Un paso del camino del campeón. `marcador` si fue un cruce; `puntos` si fue una tabla. */
export interface Paso { etapa: string; quien: string; marcador?: [number, number]; puntos?: number }

/** Lo que hizo el campeón, del primer paso al último. En una liga, el podio. */
export function caminoCampeon(t: Torneo): Paso[] {
  const id = t.campeon;
  if (!id) return [];
  const nombre = (x: string | null) => t.jugadores.find(j => j.id === x)?.nombre ?? '';
  const pasos: Paso[] = [];
  const grupo = usaGrupos(t.config) ? t.grupos.find(g => g.jugadoresIds.includes(id)) : undefined;
  if (grupo) {
    const tabla = tablaDe(t, grupo.id);
    if (!usaCuadro(t.config)) {
      // Con empate total el campeón se elige a mano: va primero aunque la tabla diga otra cosa
      return [...tabla.filter(s => s.id === id), ...tabla.filter(s => s.id !== id)].slice(0, 3)
        .map((s, i) => ({ etapa: `${i + 1}.º`, quien: nombre(s.id), puntos: s.pts })).reverse();
    }
    const puesto = tabla.findIndex(s => s.id === id);
    pasos.push({ etapa: grupo.nombre, quien: `${puesto + 1}.º del grupo`, puntos: tabla[puesto]!.pts });
  }
  for (const c of t.cruces.filter(x => x.localId === id || x.visitanteId === id).sort((a, b) => a.ronda - b.ronda)) {
    const ronda = nombreDeRonda(t, c.ronda).replace('Semifinales', 'Semifinal');
    if (!c.visitanteId) { pasos.push({ etapa: ronda, quien: 'Pase directo' }); continue; }
    const legs = motor.legsDe(t.partidosEliminacion, c.id);
    const g = motor.global(legs);
    const suyo = legs[0]?.localId === id;
    const tipo = legs[legs.length - 1]?.desempateTipo;
    pasos.push({
      etapa: `${ronda}${legs.length > 1 ? ', global' : ''}${tipo === 'penales' ? ', por penales' : ''}`,
      quien: nombre(c.localId === id ? c.visitanteId : c.localId),
      marcador: suyo ? [g.a, g.b] : [g.b, g.a]
    });
  }
  return pasos;
}

export function resumenTexto(t: Torneo): string {
  const nombre = (id: string | null) => t.jugadores.find(j => j.id === id)?.nombre ?? '';
  const partido = (p: motor.Partido) => `  ${nombre(p.localId)} ${p.jugado ? `${p.golesLocal}-${p.golesVisitante}` : 'vs'} ${nombre(p.visitanteId)}`;
  const l: string[] = [t.nombre || 'Torneo'];
  if (t.campeon) l.push(`Campeón: ${nombre(t.campeon)}`);
  for (const g of usaGrupos(t.config) ? t.grupos : []) {
    if (t.fase === 'preparacion') break;
    l.push('', g.nombre);
    tablaDe(t, g.id).forEach((s, i) => l.push(`  ${i + 1}. ${nombre(s.id)}: ${s.pts} pts, ${s.pj} PJ, ${s.dg > 0 ? '+' : ''}${s.dg} DG`));
  }
  for (const r of [...new Set(t.cruces.map(c => c.ronda))]) {
    l.push('', nombreDeRonda(t, r));
    for (const c of t.cruces.filter(x => x.ronda === r)) {
      if (!c.visitanteId) { l.push(`  ${nombre(c.localId)}: pase directo`); continue; }
      const legs = motor.legsDe(t.partidosEliminacion, c.id);
      legs.forEach(p => l.push(partido(p)));
      const u = legs[legs.length - 1];
      if (u?.desempateGanadorId) l.push(`  Avanza ${nombre(u.desempateGanadorId)}${u.desempateTipo === 'penales' ? ' por penales' : ''}`);
    }
  }
  return l.join('\n');
}
