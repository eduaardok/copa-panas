import type { Criterio, Cruce, Emparejamiento, FormatoCruce, Grupo, PartidoEliminacion, PartidoGrupo } from '../motor';

/* Esquema versionado y validación. Lo usan la app y el servidor, por eso no
   depende del navegador. Todo dato externo pasa por aquí antes de usarse. */

export const VERSION = 3;
export const LIMITES = {
  jugadores: 32, minJugadores: 2, nombreTorneo: 60, nombreJugador: 40, equipo: 40, equipos: 100,
  logo: 60_000, bytesTorneo: 256 * 1024, goles: 99
} as const;

export type Formato = 'liga' | 'eliminacion' | 'grupos_eliminacion';
export type Fase = 'preparacion' | 'grupos' | 'clasificados' | 'eliminacion' | 'finalizado';

export interface Config {
  formato: Formato;
  grupos: FormatoCruce;
  eliminacion: FormatoCruce;
  final: 'heredar' | FormatoCruce;
  penales: boolean;
  puntos: { victoria: number; empate: number; derrota: number };
  desempates: Criterio[];
}
export interface Estilo { primario: string; secundario: string; acento: string; logo: string }
export interface Jugador { id: string; nombre: string; equipo: string }
export interface Torneo {
  version: typeof VERSION;
  id: string;
  nombre: string;
  creado: number;
  actualizado: number;
  estilo: Estilo;
  conEquipos: boolean;
  equipos: string[];
  config: Config;
  fase: Fase;
  jugadores: Jugador[];
  grupos: Grupo[];
  partidosGrupos: PartidoGrupo[];
  clasificados: string[];
  /** Primera ronda mientras se arma, para no perderla al recargar. */
  borradorCruces: Emparejamiento[];
  cruces: Cruce[];
  partidosEliminacion: PartidoEliminacion[];
  campeon: string | null;
}
export interface Plantilla {
  id: string;
  nombre: string;
  conEquipos: boolean;
  equipos: string[];
  estilo: Estilo;
  config: Config;
}
export type Revision<T> = { ok: true; valor: T } | { ok: false; motivo: string };

const PATRON_ID = /^[A-Za-z0-9_-]{1,64}$/;
const PATRON_COLOR = /^#[0-9a-f]{6}$/i;
const PATRON_LOGO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]*$/;
const CRITERIOS: Criterio[] = ['directo', 'dg', 'gf', 'victorias'];

/** Error cuyo mensaje se puede mostrar a la persona. */
class ErrorDatos extends Error {}
type Objeto = Record<string, unknown>;

export function exigir(condicion: unknown, mensaje: string): asserts condicion {
  if (!condicion) throw new ErrorDatos(mensaje);
}
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);

function objeto(v: unknown, que: string): Objeto {
  exigir(esObjeto(v), `Los datos de ${que} no son válidos`);
  return v;
}
function lista(v: unknown, que: string, max: number): unknown[] {
  exigir(Array.isArray(v) && v.length <= max, `La lista de ${que} no es válida`);
  return v;
}
function texto(v: unknown, max: number): string {
  exigir(typeof v === 'string' && v.length <= max, 'Hay un texto no válido o demasiado largo');
  return v;
}
function id(v: unknown): string {
  exigir(typeof v === 'string' && PATRON_ID.test(v), 'Hay un identificador no válido');
  return v;
}
function entero(v: unknown, min: number, max: number, que: string): number {
  exigir(typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max, `Hay un valor no válido en ${que}`);
  return v;
}
function unoDe<T extends string>(v: unknown, opciones: readonly T[], que: string): T {
  exigir(opciones.includes(v as T), `El valor de ${que} no es válido`);
  return v as T;
}
function sinRepetir(valores: string[], que: string): void {
  exigir(new Set(valores).size === valores.length, `Hay ${que} repetidos`);
}

/** Ejecuta un lector y convierte sus errores en un motivo entendible. */
export function revisar<T>(leer: () => T, generico = 'El archivo no contiene un torneo'): Revision<T> {
  try {
    return { ok: true, valor: leer() };
  } catch (e) {
    return { ok: false, motivo: e instanceof ErrorDatos ? e.message : generico };
  }
}

export function leerConfig(v: unknown): Config {
  const c = objeto(v, 'reglas');
  const cruce = ['unico', 'ida_vuelta'] as const;
  const p = objeto(c.puntos, 'puntaje');
  const desempates = lista(c.desempates, 'desempates', 4).map(d => unoDe(d, CRITERIOS, 'desempates'));
  sinRepetir(desempates, 'desempates');
  return {
    formato: unoDe(c.formato, ['liga', 'eliminacion', 'grupos_eliminacion'], 'formato'),
    grupos: unoDe(c.grupos, cruce, 'formato de grupos'),
    eliminacion: unoDe(c.eliminacion, cruce, 'formato de eliminación'),
    final: unoDe(c.final, ['heredar', ...cruce], 'formato de la final'),
    penales: c.penales === true,
    puntos: { victoria: entero(p.victoria, 0, 10, 'puntaje'), empate: entero(p.empate, 0, 10, 'puntaje'), derrota: entero(p.derrota, 0, 10, 'puntaje') },
    desempates
  };
}

export function leerEstilo(v: unknown): Estilo {
  const e = objeto(v, 'colores');
  const color = (x: unknown) => {
    exigir(typeof x === 'string' && PATRON_COLOR.test(x), 'Hay un color no válido');
    return x.toLowerCase();
  };
  const logo = texto(e.logo, LIMITES.logo);
  exigir(logo === '' || PATRON_LOGO.test(logo), 'El logo no es una imagen válida');
  return { primario: color(e.primario), secundario: color(e.secundario), acento: color(e.acento), logo };
}

const leerEquipos = (v: unknown) => lista(v, 'equipos', LIMITES.equipos).map(e => texto(e, LIMITES.equipo));

export function leerPlantilla(v: unknown): Plantilla {
  const p = objeto(v, 'plantilla');
  const nombre = texto(p.nombre, LIMITES.nombreTorneo);
  exigir(nombre.trim(), 'La plantilla necesita un nombre');
  return { id: id(p.id), nombre, conEquipos: p.conEquipos === true, equipos: leerEquipos(p.equipos), estilo: leerEstilo(p.estilo), config: leerConfig(p.config) };
}

function leerGoles(p: Objeto): { golesLocal: number | null; golesVisitante: number | null; jugado: boolean } {
  if (p.jugado !== true) return { golesLocal: null, golesVisitante: null, jugado: false };
  return { golesLocal: entero(p.golesLocal, 0, 999, 'marcador'), golesVisitante: entero(p.golesVisitante, 0, 999, 'marcador'), jugado: true };
}

export function leerTorneo(v: unknown): Torneo {
  const t = objeto(v, 'torneo');
  exigir(typeof t.version === 'number' && t.version <= VERSION, 'El torneo es de una versión más nueva de la app');
  exigir(t.version === VERSION, 'La versión del torneo no es válida');
  const fase = unoDe(t.fase, ['preparacion', 'grupos', 'clasificados', 'eliminacion', 'finalizado'] as const, 'fase');
  const config = leerConfig(t.config);
  const enPreparacion = fase === 'preparacion';

  const jugadores = lista(t.jugadores, 'jugadores', LIMITES.jugadores).map(x => {
    const j = objeto(x, 'jugadores');
    const nombre = texto(j.nombre, LIMITES.nombreJugador);
    exigir(enPreparacion || nombre.trim(), 'Hay un jugador sin nombre');
    return { id: id(j.id), nombre, equipo: texto(j.equipo, LIMITES.equipo) };
  });
  const ids = new Set(jugadores.map(j => j.id));
  exigir(ids.size === jugadores.length, 'Hay jugadores repetidos');
  exigir(enPreparacion || ids.size >= LIMITES.minJugadores, 'El torneo no tiene suficientes jugadores');
  const jugador = (x: unknown): string => {
    exigir(typeof x === 'string' && ids.has(x), 'Hay una referencia a un jugador que no existe');
    return x;
  };
  const jugadorONulo = (x: unknown) => (x === null || x === undefined ? null : jugador(x));

  const grupos = lista(t.grupos, 'grupos', LIMITES.jugadores).map(x => {
    const g = objeto(x, 'grupos');
    return { id: id(g.id), nombre: texto(g.nombre, 40), jugadoresIds: lista(g.jugadoresIds, 'jugadores', LIMITES.jugadores).map(jugador) };
  });
  sinRepetir(grupos.map(g => g.id), 'grupos');
  sinRepetir(grupos.flatMap(g => g.jugadoresIds), 'jugadores en los grupos');
  const miembros = new Map(grupos.map(g => [g.id, new Set(g.jugadoresIds)]));

  const partidosGrupos = lista(t.partidosGrupos, 'partidos', 1000).map(x => {
    const p = objeto(x, 'partidos');
    const grupoId = id(p.grupoId);
    const localId = jugador(p.localId);
    const visitanteId = jugador(p.visitanteId);
    const m = miembros.get(grupoId);
    exigir(m?.has(localId) && m.has(visitanteId) && localId !== visitanteId, 'Hay un partido no válido');
    return { id: id(p.id), grupoId, jornada: entero(p.jornada, 1, 200, 'jornada'), localId, visitanteId, ...leerGoles(p) };
  });

  const clasificados = lista(t.clasificados, 'clasificados', LIMITES.jugadores).map(jugador);
  sinRepetir(clasificados, 'clasificados');
  const borradorCruces = lista(t.borradorCruces, 'cruces', 16).map(x => {
    const c = objeto(x, 'cruces');
    return { localId: jugadorONulo(c.localId), visitanteId: jugadorONulo(c.visitanteId) };
  });
  const cruces = lista(t.cruces, 'cruces', 64).map(x => {
    const c = objeto(x, 'cruces');
    const localId = jugador(c.localId);
    const visitanteId = jugadorONulo(c.visitanteId);
    exigir(localId !== visitanteId, 'Hay un cruce no válido');
    return { id: id(c.id), ronda: entero(c.ronda, 0, 5, 'ronda'), posicion: entero(c.posicion, 0, 31, 'cruce'), localId, visitanteId };
  });
  sinRepetir(cruces.map(c => c.id), 'cruces');
  const idsCruces = new Set(cruces.map(c => c.id));

  const partidosEliminacion = lista(t.partidosEliminacion, 'partidos', 128).map(x => {
    const p = objeto(x, 'partidos');
    const localId = jugador(p.localId);
    const visitanteId = jugador(p.visitanteId);
    const cruceId = id(p.cruceId);
    const delCruce = (y: unknown) => {
      const j = jugadorONulo(y);
      exigir(j === null || j === localId || j === visitanteId, 'Hay un ganador no válido');
      return j;
    };
    exigir(localId !== visitanteId && idsCruces.has(cruceId), 'Hay un partido de eliminación no válido');
    const desempateGanadorId = delCruce(p.desempateGanadorId);
    const leg: 1 | 2 = p.leg === 2 ? 2 : 1;
    const desempateTipo: 'penales' | 'manual' | null = desempateGanadorId ? (p.desempateTipo === 'manual' ? 'manual' : 'penales') : null;
    return { id: id(p.id), cruceId, ronda: entero(p.ronda, 0, 5, 'ronda'), leg, localId, visitanteId, ...leerGoles(p), ganadorId: delCruce(p.ganadorId), desempateGanadorId, desempateTipo };
  });
  sinRepetir([...partidosGrupos, ...partidosEliminacion].map(p => p.id), 'partidos');
  sinRepetir(partidosEliminacion.map(p => `${p.cruceId}/${p.leg}`), 'partidos de un cruce');

  const campeon = jugadorONulo(t.campeon);
  exigir((fase === 'finalizado') === (campeon !== null), 'El campeón no corresponde a la fase del torneo');
  if (fase === 'grupos') exigir(partidosGrupos.length > 0, 'El torneo no tiene partidos');
  if (fase === 'eliminacion' || (fase === 'finalizado' && config.formato !== 'liga')) exigir(cruces.length > 0, 'El torneo no tiene cruces');

  return {
    version: VERSION, id: id(t.id), nombre: texto(t.nombre, LIMITES.nombreTorneo),
    creado: entero(t.creado, 0, 1e14, 'fecha'), actualizado: entero(t.actualizado, 0, 1e14, 'fecha'),
    estilo: leerEstilo(t.estilo), conEquipos: t.conEquipos === true, equipos: leerEquipos(t.equipos), config, fase,
    jugadores, grupos, partidosGrupos, clasificados, borradorCruces, cruces, partidosEliminacion, campeon
  };
}
