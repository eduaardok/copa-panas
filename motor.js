/* ============================================================
   MOTOR DE TORNEO — motor.js
   Cálculo puro: calendario, posiciones/desempates, generación y
   avance de bracket de eliminación.

   REGLA DURA (Principio II de la constitución): este archivo NO
   debe referenciar nombres de competición, textos de interfaz,
   colores ni pools de equipos. Toda variación de comportamiento
   entra exclusivamente por parámetros. Verificable con:
   grep -inE "mundial|champions|fc ?26|EQUIPOS_POOL|COMPETICIONES" motor.js
   (debe devolver 0 resultados).
============================================================ */

'use strict';

// ── IDs únicos (utilidad compartida, sin datos de competición) ─

let _idCounter = Date.now();
function nuevoId() { return `id_${_idCounter++}`; }

// ── Generación de calendario de fase de grupos ──────────────────

/**
 * @param {{id:string, jugadoresIds:string[]}[]} grupos
 * @param {'unico'|'ida_vuelta'} formatoGrupos
 * @returns partido[]
 */
function generarCalendarioGrupos(grupos, formatoGrupos) {
  const partidos = [];
  grupos.forEach(grupo => {
    const jugs = grupo.jugadoresIds;
    for (let i = 0; i < jugs.length; i++) {
      for (let j = i + 1; j < jugs.length; j++) {
        partidos.push({
          id: nuevoId(),
          grupoId: grupo.id,
          localId: jugs[i],
          visitanteId: jugs[j],
          golesLocal: null,
          golesVisitante: null,
          jugado: false,
          vuelta: false
        });
        if (formatoGrupos === 'ida_vuelta') {
          partidos.push({
            id: nuevoId(),
            grupoId: grupo.id,
            localId: jugs[j],
            visitanteId: jugs[i],
            golesLocal: null,
            golesVisitante: null,
            jugado: false,
            vuelta: true
          });
        }
      }
    }
  });
  return partidos;
}

// ── Cálculo de posiciones y desempates ──────────────────────────

/**
 * @param {partido[]} partidosGrupo Partidos (jugados o no) de UN grupo.
 * @param {string[]} jugadoresIds IDs de los jugadores de ese grupo.
 * @returns tabla ordenada [{ id, pj, pg, pe, pp, gf, gc, dg, pts }]
 */
function calcularPosiciones(partidosGrupo, jugadoresIds) {
  const stats = {};
  jugadoresIds.forEach(jid => {
    stats[jid] = { id: jid, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dg: 0, pts: 0 };
  });

  const partidos = partidosGrupo.filter(p => p.jugado);
  partidos.forEach(p => {
    const gl = p.golesLocal;
    const gv = p.golesVisitante;
    stats[p.localId].pj++;
    stats[p.visitanteId].pj++;
    stats[p.localId].gf += gl;
    stats[p.localId].gc += gv;
    stats[p.visitanteId].gf += gv;
    stats[p.visitanteId].gc += gl;
    if (gl > gv) {
      stats[p.localId].pg++;
      stats[p.localId].pts += 3;
      stats[p.visitanteId].pp++;
    } else if (gl < gv) {
      stats[p.visitanteId].pg++;
      stats[p.visitanteId].pts += 3;
      stats[p.localId].pp++;
    } else {
      stats[p.localId].pe++;
      stats[p.localId].pts++;
      stats[p.visitanteId].pe++;
      stats[p.visitanteId].pts++;
    }
  });

  Object.values(stats).forEach(s => { s.dg = s.gf - s.gc; });

  const lista = jugadoresIds.map(jid => stats[jid]);
  return ordenarPosiciones(lista, partidos);
}

/** Puntos → diferencia → goles a favor. 0 si siguen empatados. */
function compararEstadisticas(a, b) {
  return (b.pts - a.pts) || (b.dg - a.dg) || (b.gf - a.gf);
}

/**
 * Ordena por criterios generales y resuelve los empates totales con una
 * minitabla: solo los partidos jugados entre TODOS los empatados (ambos
 * partidos en ida/vuelta). Si persiste el empate conserva el orden recibido.
 */
function ordenarPosiciones(lista, partidosJugados) {
  const ordenada = [...lista].sort(compararEstadisticas);
  const resultado = [];
  for (let i = 0; i < ordenada.length;) {
    let j = i + 1;
    while (j < ordenada.length && compararEstadisticas(ordenada[i], ordenada[j]) === 0) j++;
    const empatados = ordenada.slice(i, j);
    if (empatados.length > 1) {
      const ids = new Set(empatados.map(s => s.id));
      const mini = {};
      ids.forEach(id => { mini[id] = { pts: 0, dg: 0, gf: 0 }; });
      partidosJugados.forEach(p => {
        if (!ids.has(p.localId) || !ids.has(p.visitanteId)) return;
        const l = mini[p.localId];
        const v = mini[p.visitanteId];
        const dif = p.golesLocal - p.golesVisitante;
        l.gf += p.golesLocal; l.dg += dif;
        v.gf += p.golesVisitante; v.dg -= dif;
        if (dif > 0) l.pts += 3;
        else if (dif < 0) v.pts += 3;
        else { l.pts++; v.pts++; }
      });
      empatados.sort((a, b) => compararEstadisticas(mini[a.id], mini[b.id]));
    }
    resultado.push(...empatados);
    i = j;
  }
  return resultado;
}

/**
 * @param {{grupoId:string, grupoNombre:string, posiciones:object[]}[]} gruposConPosiciones
 *   Salida ya calculada de calcularPosiciones() por cada grupo.
 * @returns lista general ordenada por rank dentro de grupo → pts → dg → gf
 */
function calcularClasificadosGeneral(gruposConPosiciones) {
  const todas = [];
  gruposConPosiciones.forEach(g => {
    g.posiciones.forEach((s, rank) => {
      todas.push({ ...s, grupoId: g.grupoId, grupoNombre: g.grupoNombre, rank });
    });
  });
  todas.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.dg !== a.dg) return b.dg - a.dg;
    return b.gf - a.gf;
  });
  return todas;
}

// ── Generación de bracket de eliminación ────────────────────────

/**
 * @param {{id:string, localId:string, visitanteId:string}[]} cruces
 * @param {number} ronda
 * @param {'unico'|'ida_vuelta'} formatoEliminacion
 * @returns partido[] — 1 partido por cruce (leg 1) si 'unico', 2 (leg 1 y leg 2,
 *   local/visitante invertidos) si 'ida_vuelta'
 */
function generarPartidosEliminacion(cruces, ronda, formatoEliminacion) {
  const partidos = [];
  cruces.forEach(c => {
    partidos.push({
      id: nuevoId(),
      cruceId: c.id,
      ronda,
      leg: 1,
      localId: c.localId,
      visitanteId: c.visitanteId,
      golesLocal: null,
      golesVisitante: null,
      ganadorId: null,
      desempateGanadorId: null,
      desempateTipo: null,
      jugado: false
    });
    if (formatoEliminacion === 'ida_vuelta') {
      partidos.push({
        id: nuevoId(),
        cruceId: c.id,
        ronda,
        leg: 2,
        localId: c.visitanteId,
        visitanteId: c.localId,
        golesLocal: null,
        golesVisitante: null,
        ganadorId: null,
        desempateGanadorId: null,
        desempateTipo: null,
        jugado: false
      });
    }
  });
  return partidos;
}

// ── Avance de bracket de eliminación ────────────────────────────

/**
 * Resuelve UN cruce (1 o 2 legs) por marcador agregado, tan pronto como
 * todos sus legs estén jugados — independiente de los demás cruces de la
 * ronda (mismo momento de resolución que v1 con partido único).
 *
 * @param {partido[]} legsDelCruce Los 1 o 2 partidos de un mismo cruceId.
 * @param {{penales:boolean}} configFormato
 * @returns {{resuelto:boolean, ganadorId?:string, pendiente?:'penales'|'manual'}}
 *   `pendiente` indica qué debe pedir la UI cuando hay empate agregado sin
 *   `desempateGanadorId` todavía cargado en el último leg.
 */
function resolverCruce(legsDelCruce, configFormato) {
  const legs = [...legsDelCruce].sort((a, b) => (a.leg || 1) - (b.leg || 1));
  if (!legs.every(p => p.jugado)) return { resuelto: false };

  const primero = legs[0];
  let golesA = 0;
  let golesB = 0; // A = primero.localId, B = primero.visitanteId
  legs.forEach(leg => {
    if (leg.localId === primero.localId) {
      golesA += leg.golesLocal;
      golesB += leg.golesVisitante;
    } else {
      golesA += leg.golesVisitante;
      golesB += leg.golesLocal;
    }
  });

  const ultimoLeg = legs[legs.length - 1];
  if (golesA > golesB) return { resuelto: true, ganadorId: primero.localId };
  if (golesB > golesA) return { resuelto: true, ganadorId: primero.visitanteId };
  if (ultimoLeg.desempateGanadorId) return { resuelto: true, ganadorId: ultimoLeg.desempateGanadorId };
  return { resuelto: false, pendiente: configFormato.penales ? 'penales' : 'manual' };
}

// ── Armado del cuadro con pases directos ────────────────────────

/** Menor potencia de dos que alcanza para `n` participantes (mínimo 2). */
function tamanoCuadro(n) {
  let t = 2;
  while (t < n) t *= 2;
  return t;
}

/**
 * Propone la primera ronda con siembra estándar: el mejor contra el peor y
 * los dos primeros en mitades opuestas. Los lugares que sobran son pases
 * directos (visitanteId null) para los mejor ubicados.
 *
 * @param {string[]} idsOrdenados Clasificados, del mejor al peor.
 * @returns {{localId:string, visitanteId:string|null}[]} en orden de posición
 */
function proponerCruces(idsOrdenados) {
  const tamano = tamanoCuadro(idsOrdenados.length);
  let siembra = [1, 2];
  while (siembra.length < tamano) {
    const suma = siembra.length * 2 + 1;
    siembra = siembra.flatMap(n => [n, suma - n]);
  }
  const cruces = [];
  for (let i = 0; i < tamano; i += 2) {
    const [mejor, peor] = [siembra[i], siembra[i + 1]].sort((a, b) => a - b);
    cruces.push({ localId: idsOrdenados[mejor - 1], visitanteId: idsOrdenados[peor - 1] || null });
  }
  return cruces;
}

/**
 * @param {{localId:string|null, visitanteId:string|null}[]} cruces
 * @param {string[]} clasificados
 * @returns {{valido:boolean, motivo?:'incompleto'|'repetido'|'ausente'|'cantidad'}}
 */
function validarCruces(cruces, clasificados) {
  if (cruces.length !== tamanoCuadro(clasificados.length) / 2) return { valido: false, motivo: 'cantidad' };
  const usados = [];
  for (const c of cruces) {
    if (!c.localId) return { valido: false, motivo: 'incompleto' };
    usados.push(c.localId);
    if (c.visitanteId) usados.push(c.visitanteId);
  }
  if (new Set(usados).size !== usados.length) return { valido: false, motivo: 'repetido' };
  if (usados.length !== clasificados.length || clasificados.some(id => !usados.includes(id))) {
    return { valido: false, motivo: 'ausente' };
  }
  return { valido: true };
}

// ── Cuadro completo a partir de los resultados ──────────────────

function legsOrdenados(partidos, cruceId) {
  return partidos.filter(p => p.cruceId === cruceId).sort((a, b) => (a.leg || 1) - (b.leg || 1));
}

/**
 * Completa `cruces` para datos que solo guardaban la primera ronda: deduce los
 * cruces de cada ronda del orden en que se guardaron sus partidos.
 */
function completarCruces(cruces, partidos) {
  const porId = new Map(cruces.map(c => [c.id, { ...c, ronda: c.ronda || 0 }]));
  const cuenta = {};
  porId.forEach(c => {
    if (typeof c.posicion !== 'number') c.posicion = cuenta[c.ronda] || 0;
    cuenta[c.ronda] = Math.max(cuenta[c.ronda] || 0, c.posicion + 1);
  });
  partidos.forEach(p => {
    if (porId.has(p.cruceId)) return;
    const posicion = cuenta[p.ronda] || 0;
    cuenta[p.ronda] = posicion + 1;
    porId.set(p.cruceId, { id: p.cruceId, ronda: p.ronda, posicion, localId: p.localId, visitanteId: p.visitanteId });
  });
  return [...porId.values()].sort((a, b) => a.ronda - b.ronda || a.posicion - b.posicion);
}

/**
 * Recalcula TODO el cuadro desde la primera ronda. No modifica lo que recibe.
 * Conserva cada cruce cuyos participantes no cambiaron y descarta el resto,
 * por lo que sirve igual para avanzar, corregir y previsualizar.
 *
 * @param {object[]} cruces
 * @param {partido[]} partidos
 * @param {{eliminacion:string, final?:string, penales:boolean}} formato
 * @returns {{cruces:object[], partidos:partido[], campeon:string|null, descartados:partido[]}}
 *   `descartados`: partidos con resultado que dejan de valer.
 */
function reconstruirCuadro(cruces, partidos, formato) {
  const previos = completarCruces(cruces, partidos);
  const copia = partidos.map(p => ({ ...p }));
  const nuevosCruces = [];
  const nuevosPartidos = [];
  let campeon = null;
  let ronda = 0;
  let actuales = previos.filter(c => c.ronda === 0);

  while (actuales.length > 0) {
    const ganadores = [];
    for (const cruce of actuales) {
      nuevosCruces.push(cruce);
      if (!cruce.visitanteId) { ganadores.push(cruce.localId); continue; }
      const legs = legsOrdenados(copia, cruce.id);
      nuevosPartidos.push(...legs);
      const ultimo = legs[legs.length - 1];
      legs.forEach(l => {
        l.ganadorId = null;
        if (l !== ultimo) { l.desempateGanadorId = null; l.desempateTipo = null; }
      });
      // El desempate solo vale si el global sigue empatado
      const sinDesempate = legs.map(l => ({ ...l, desempateGanadorId: null }));
      if (resolverCruce(sinDesempate, formato).resuelto) {
        ultimo.desempateGanadorId = null;
        ultimo.desempateTipo = null;
      }
      const res = resolverCruce(legs, formato);
      if (res.resuelto) ultimo.ganadorId = res.ganadorId;
      ganadores.push(res.resuelto ? res.ganadorId : null);
    }
    if (ganadores.includes(null)) break;
    if (ganadores.length === 1) { campeon = ganadores[0]; break; }

    ronda++;
    const siguientes = [];
    const total = Math.ceil(ganadores.length / 2);
    for (let pos = 0; pos < total; pos++) {
      const localId = ganadores[pos * 2];
      const visitanteId = ganadores[pos * 2 + 1] || null;
      // Se busca por participantes: los datos antiguos podían omitir cruces
      const igual = previos.find(c => c.ronda === ronda && c.localId === localId && (c.visitanteId || null) === visitanteId);
      if (igual) { siguientes.push({ ...igual, posicion: pos }); continue; }
      const nuevo = { id: nuevoId(), ronda, posicion: pos, localId, visitanteId };
      siguientes.push(nuevo);
      if (visitanteId) {
        const tipo = total === 1 && formato.final && formato.final !== 'heredar' ? formato.final : formato.eliminacion;
        copia.push(...generarPartidosEliminacion([nuevo], ronda, tipo));
      }
    }
    actuales = siguientes;
  }

  const vigentes = new Set(nuevosPartidos.map(p => p.id));
  const descartados = partidos.filter(p => p.jugado && !vigentes.has(p.id));
  return { cruces: nuevosCruces, partidos: nuevosPartidos, campeon, descartados };
}

/** true si las rondas guardadas o el campeón no corresponden a los resultados. */
function cuadroIncoherente(cruces, partidos, campeon, formato) {
  if (partidos.length === 0 && cruces.length === 0) return false;
  const r = reconstruirCuadro(cruces, partidos, formato);
  if ((r.campeon || null) !== (campeon || null) || r.descartados.length > 0) return true;
  const antes = new Set(completarCruces(cruces, partidos).map(c => c.id));
  return r.cruces.some(c => !antes.has(c.id));
}

// ── Reparto en grupos ───────────────────────────────────────────

/**
 * Reparte jugadores ya mezclados en grupos cuyo tamaño difiere como máximo en
 * uno, respetando las cabezas de grupo.
 * @param {string[]} ids Todos los jugadores, incluidas las cabezas.
 * @param {number} numGrupos
 * @param {Object<number,string>} cabezas índice de grupo → id
 * @returns {string[][]}
 */
function repartirEnGrupos(ids, numGrupos, cabezas = {}) {
  const grupos = Array.from({ length: numGrupos }, (_, g) => (cabezas[g] ? [cabezas[g]] : []));
  const fijos = new Set(Object.values(cabezas));
  ids.filter(id => !fijos.has(id)).forEach(id => {
    grupos.reduce((menor, g) => (g.length < menor.length ? g : menor)).push(id);
  });
  return grupos;
}

// ── Nombres de ronda (terminología genérica de bracket, no de competición) ─

const NOMBRES_RONDAS = {
  2: 'Final',
  4: 'Semifinales',
  8: 'Cuartos de final',
  16: 'Octavos de final',
  32: 'Dieciseisavos'
};

/**
 * @param {number} totalEquipos Cantidad de equipos que arrancan la ronda (potencia de 2).
 * @returns {string|undefined} Nombre canónico, o undefined si `totalEquipos` no es
 *   una potencia de 2 conocida — el llamador decide el fallback (ver app.js).
 */
function nombreDeRonda(totalEquipos) {
  return NOMBRES_RONDAS[totalEquipos];
}
