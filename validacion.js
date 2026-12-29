/* ============================================================
   VALIDACIÓN DE TORNEOS — validacion.js
   Revisa archivos importados y datos guardados ANTES de que toquen
   el estado (Principio VII). Funciones puras: no leen el DOM ni
   localStorage, y nunca modifican lo que reciben.
============================================================ */

'use strict';

const FASES_VALIDAS = ['setup', 'equipos', 'grupos_config', 'fase_grupos', 'clasificados', 'eliminacion', 'finalizado'];
const MAX_JUGADORES = 32;
const PATRON_ID = /^[A-Za-z0-9_-]{1,64}$/;
const PATRON_LOGO = /^data:image\/[a-z0-9.+-]{1,20};base64,[A-Za-z0-9+/=]*$/i;

/** Error con un mensaje apto para mostrar a la persona. */
class ErrorTorneo extends Error {}

function exigir(condicion, mensaje) {
  if (!condicion) throw new ErrorTorneo(mensaje);
}

function esObjeto(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function listaDe(v, nombre, max) {
  if (v === undefined || v === null) return [];
  exigir(Array.isArray(v) && v.length <= max && v.every(esObjeto), `La lista de ${nombre} no es válida`);
  return v;
}

function textoDe(v, max) {
  if (v === undefined || v === null) return '';
  exigir(typeof v === 'string' && v.length <= max, 'Hay un texto no válido o demasiado largo');
  return v;
}

function idDe(v) {
  exigir(typeof v === 'string' && PATRON_ID.test(v), 'Hay un identificador no válido');
  return v;
}

function golesDe(partido) {
  if (!partido.jugado) return { golesLocal: null, golesVisitante: null, jugado: false };
  const { golesLocal, golesVisitante } = partido;
  exigir([golesLocal, golesVisitante].every(g => Number.isInteger(g) && g >= 0 && g <= 999), 'Hay un marcador no válido');
  return { golesLocal, golesVisitante, jugado: true };
}

function sinRepetir(ids, nombre) {
  exigir(new Set(ids).size === ids.length, `Hay ${nombre} repetidos`);
}

/**
 * Valida y normaliza un torneo. Acepta los esquemas anteriores: sin `version`
 * (solo existía una competición) y con `penalGanadorId`.
 *
 * @param {*} datos Resultado de JSON.parse.
 * @param {{competiciones:string[], competicionAntigua:string, version:number}} opciones
 * @returns {{ok:true, torneo:object} | {ok:false, motivo:string}}
 */
function validarTorneo(datos, opciones) {
  try {
    return { ok: true, torneo: normalizarTorneo(datos, opciones) };
  } catch (e) {
    return { ok: false, motivo: e instanceof ErrorTorneo ? e.message : 'El archivo no contiene un torneo' };
  }
}

function normalizarTorneo(datos, { competiciones, competicionAntigua, version }) {
  exigir(esObjeto(datos) && Array.isArray(datos.jugadores) && typeof datos.fase === 'string', 'El archivo no contiene un torneo');
  const antiguo = datos.version === undefined;
  exigir(antiguo || Number.isInteger(datos.version), 'La versión del archivo no es válida');
  exigir(antiguo || datos.version <= version, 'El archivo es de una versión más nueva de la app');
  exigir(FASES_VALIDAS.includes(datos.fase), 'La fase del torneo no es válida');

  const competicion = antiguo ? competicionAntigua : datos.competicion;
  exigir(competiciones.includes(competicion), 'La competición del archivo no existe en esta app');

  const cf = antiguo ? { grupos: 'unico', eliminacion: 'unico', penales: true } : datos.configFormato;
  const esFormato = v => v === 'unico' || v === 'ida_vuelta';
  exigir(esObjeto(cf) && esFormato(cf.grupos) && esFormato(cf.eliminacion), 'El formato del torneo no es válido');
  const final = cf.final === undefined ? 'heredar' : cf.final;
  exigir(final === 'heredar' || esFormato(final), 'El formato de la final no es válido');

  const metaDatos = datos.meta === undefined ? {} : datos.meta;
  exigir(esObjeto(metaDatos), 'Los datos generales no son válidos');
  const logo = textoDe(metaDatos.logo, 20000000);
  exigir(logo === '' || PATRON_LOGO.test(logo), 'El logo no es una imagen válida');
  const meta = { nombre: textoDe(metaDatos.nombre, 200), logo, tema: metaDatos.tema === 'light' ? 'light' : 'dark' };
  if (metaDatos.avisoCuadro === true) meta.avisoCuadro = true;

  const jugadores = listaDe(datos.jugadores, 'jugadores', MAX_JUGADORES).map(j => {
    const nombre = textoDe(j.nombre, 100);
    exigir(nombre.trim() !== '', 'Hay un jugador sin nombre');
    return { id: idDe(j.id), nombre, equipo: textoDe(j.equipo, 100) };
  });
  const ids = new Set(jugadores.map(j => j.id));
  sinRepetir(jugadores.map(j => j.id), 'jugadores');
  const jugadorDe = v => {
    exigir(typeof v === 'string' && ids.has(v), 'Hay una referencia a un jugador que no existe');
    return v;
  };
  const jugadorONulo = v => (v === null || v === undefined || v === '' ? null : jugadorDe(v));

  const grupos = listaDe(datos.grupos, 'grupos', MAX_JUGADORES + 1).map(g => {
    exigir(Array.isArray(g.jugadoresIds), 'Hay un grupo no válido');
    return { id: idDe(g.id), nombre: textoDe(g.nombre, 100), jugadoresIds: g.jugadoresIds.map(jugadorDe) };
  });
  sinRepetir(grupos.map(g => g.id), 'grupos');
  sinRepetir(grupos.flatMap(g => g.jugadoresIds), 'jugadores en los grupos');
  const porGrupo = new Map(grupos.map(g => [g.id, new Set(g.jugadoresIds)]));

  const partidosGrupos = listaDe(datos.partidos_grupos, 'partidos', 1000).map(p => {
    const miembros = porGrupo.get(p.grupoId);
    exigir(miembros && miembros.has(p.localId) && miembros.has(p.visitanteId) && p.localId !== p.visitanteId,
      'Hay un partido de grupos no válido');
    return { id: idDe(p.id), grupoId: p.grupoId, localId: p.localId, visitanteId: p.visitanteId, ...golesDe(p), vuelta: p.vuelta === true };
  });
  sinRepetir(partidosGrupos.map(p => p.id), 'partidos');

  const clasificados = (datos.clasificados || []);
  exigir(Array.isArray(clasificados), 'La lista de clasificados no es válida');
  clasificados.forEach(jugadorDe);
  sinRepetir(clasificados, 'clasificados');

  const rondaDe = v => {
    exigir(Number.isInteger(v) && v >= 0 && v <= 5, 'Hay una ronda no válida');
    return v;
  };
  const cruces = listaDe(datos.cruces, 'cruces', 64).map((c, i) => {
    const visitanteId = jugadorONulo(c.visitanteId);
    const localId = jugadorDe(c.localId);
    exigir(localId !== visitanteId, 'Hay un cruce no válido');
    const posicion = c.posicion === undefined ? i : c.posicion;
    exigir(Number.isInteger(posicion) && posicion >= 0 && posicion < 32, 'Hay un cruce no válido');
    return { id: idDe(c.id), ronda: rondaDe(c.ronda === undefined ? 0 : c.ronda), posicion, localId, visitanteId };
  });
  sinRepetir(cruces.map(c => c.id), 'cruces');

  const partidosEliminacion = listaDe(datos.partidos_eliminacion, 'partidos de eliminación', 128).map(p => {
    const localId = jugadorDe(p.localId);
    const visitanteId = jugadorDe(p.visitanteId);
    const esDelCruce = v => v === null || v === localId || v === visitanteId;
    const ganadorId = jugadorONulo(p.ganadorId);
    const penal = jugadorONulo(p.penalGanadorId);
    const desempateGanadorId = jugadorONulo(p.desempateGanadorId) || penal;
    exigir(localId !== visitanteId && esDelCruce(ganadorId) && esDelCruce(desempateGanadorId), 'Hay un partido de eliminación no válido');
    return {
      // La primera versión no guardaba el cruce de las rondas posteriores: cada partido era uno
      id: idDe(p.id), cruceId: p.cruceId === null ? `cruce_${idDe(p.id)}`.slice(0, 64) : idDe(p.cruceId), ronda: rondaDe(p.ronda), leg: p.leg === 2 ? 2 : 1,
      localId, visitanteId, ...golesDe(p), ganadorId, desempateGanadorId,
      desempateTipo: desempateGanadorId ? (p.desempateTipo === 'manual' ? 'manual' : 'penales') : null
    };
  });
  sinRepetir(partidosEliminacion.map(p => p.id), 'partidos');
  sinRepetir(partidosEliminacion.map(p => `${p.cruceId}/${p.leg}`), 'partidos de un cruce');

  const campeon = jugadorONulo(datos.campeon);
  const { fase } = datos;
  if (fase !== 'setup') exigir(jugadores.length >= 2, 'El torneo no tiene suficientes jugadores');
  if (['fase_grupos', 'clasificados', 'eliminacion', 'finalizado'].includes(fase)) {
    exigir(grupos.length > 0, 'El torneo no tiene grupos');
  }
  if (fase === 'eliminacion' || fase === 'finalizado') {
    exigir(partidosEliminacion.length > 0 && partidosEliminacion.some(p => p.ronda === 0), 'El torneo no tiene cruces de eliminación');
  }
  if (fase === 'finalizado') exigir(campeon, 'El torneo finalizado no tiene campeón');

  return {
    version, competicion, configFormato: { grupos: cf.grupos, eliminacion: cf.eliminacion, final, penales: cf.penales !== false },
    meta, jugadores, grupos, partidos_grupos: partidosGrupos, clasificados: [...clasificados],
    cruces, partidos_eliminacion: partidosEliminacion, campeon, fase
  };
}
