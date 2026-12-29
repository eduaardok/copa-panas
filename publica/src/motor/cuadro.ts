import { nuevoId } from './ids';
import type { Cruce, Emparejamiento, FormatoCruce, PartidoEliminacion, ReglasCuadro } from './tipos';

export type MotivoCruces = 'incompleto' | 'repetido' | 'ausente' | 'cantidad';

/** Menor potencia de dos que alcanza para n participantes (mínimo 2). */
export function tamanoCuadro(n: number): number {
  let t = 2;
  while (t < n) t *= 2;
  return t;
}

/** Siembra estándar: los dos primeros en mitades opuestas y pases directos para los mejores. */
export function proponerCruces(idsOrdenados: string[]): { localId: string; visitanteId: string | null }[] {
  const tamano = tamanoCuadro(idsOrdenados.length);
  let siembra = [1, 2];
  while (siembra.length < tamano) {
    const suma = siembra.length * 2 + 1;
    siembra = siembra.flatMap(n => [n, suma - n]);
  }
  const cruces = [];
  for (let i = 0; i < tamano; i += 2) {
    const [mejor, peor] = [siembra[i]!, siembra[i + 1]!].sort((a, b) => a - b) as [number, number];
    cruces.push({ localId: idsOrdenados[mejor - 1]!, visitanteId: idsOrdenados[peor - 1] ?? null });
  }
  return cruces;
}

export function validarCruces(cruces: Emparejamiento[], clasificados: string[]): { valido: boolean; motivo?: MotivoCruces } {
  if (cruces.length !== tamanoCuadro(clasificados.length) / 2) return { valido: false, motivo: 'cantidad' };
  const usados: string[] = [];
  for (const c of cruces) {
    if (!c.localId) return { valido: false, motivo: 'incompleto' };
    usados.push(c.localId);
    if (c.visitanteId) usados.push(c.visitanteId);
  }
  if (new Set(usados).size !== usados.length) return { valido: false, motivo: 'repetido' };
  if (usados.length !== clasificados.length || clasificados.some(id => !usados.includes(id))) return { valido: false, motivo: 'ausente' };
  return { valido: true };
}

/** Intercambia dos lugares del cuadro (null = pase directo). Ningún cruce puede quedar vacío. */
export function intercambiarLugares(cruces: Emparejamiento[], a: [number, 'localId' | 'visitanteId'], b: [number, 'localId' | 'visitanteId']): Emparejamiento[] {
  const copia = cruces.map(c => ({ ...c }));
  const [ca, cb] = [copia[a[0]]!, copia[b[0]]!];
  [ca[a[1]], cb[b[1]]] = [cb[b[1]], ca[a[1]]];
  for (const c of [ca, cb]) if (!c.localId) { c.localId = c.visitanteId; c.visitanteId = null; }
  return copia.some(c => !c.localId) ? cruces : copia;
}

export function generarPartidosEliminacion(cruces: Pick<Cruce, 'id' | 'localId' | 'visitanteId'>[], ronda: number, formato: FormatoCruce): PartidoEliminacion[] {
  return cruces.filter(c => c.visitanteId).flatMap(c => {
    const crear = (leg: 1 | 2, localId: string, visitanteId: string): PartidoEliminacion => ({
      id: nuevoId(), cruceId: c.id, ronda, leg, localId, visitanteId, golesLocal: null, golesVisitante: null,
      ganadorId: null, desempateGanadorId: null, desempateTipo: null, jugado: false
    });
    const ida = crear(1, c.localId, c.visitanteId!);
    return formato === 'ida_vuelta' ? [ida, crear(2, c.visitanteId!, c.localId)] : [ida];
  });
}

export function legsDe(partidos: PartidoEliminacion[], cruceId: string): PartidoEliminacion[] {
  return partidos.filter(p => p.cruceId === cruceId).sort((a, b) => (a.leg || 1) - (b.leg || 1));
}

/** Global de un cruce visto desde el local de su primer partido. */
export function global(legs: PartidoEliminacion[]): { a: number; b: number; completo: boolean } {
  let a = 0;
  let b = 0;
  for (const l of legs) {
    if (!l.jugado) continue;
    const directo = l.localId === legs[0]!.localId;
    a += (directo ? l.golesLocal : l.golesVisitante) ?? 0;
    b += (directo ? l.golesVisitante : l.golesLocal) ?? 0;
  }
  return { a, b, completo: legs.length > 0 && legs.every(l => l.jugado) };
}

function ganadorDe(legs: PartidoEliminacion[]): { ganador: string | null; empatado: boolean } {
  const g = global(legs);
  if (!g.completo) return { ganador: null, empatado: false };
  if (g.a !== g.b) return { ganador: g.a > g.b ? legs[0]!.localId : legs[0]!.visitanteId, empatado: false };
  return { ganador: legs.at(-1)!.desempateGanadorId, empatado: true };
}

/** Deduce los cruces de datos que solo guardaban la primera ronda. */
export function completarCruces(cruces: Cruce[], partidos: PartidoEliminacion[]): Cruce[] {
  const porId = new Map(cruces.map(c => [c.id, { ...c }]));
  const cuenta: Record<number, number> = {};
  porId.forEach(c => { cuenta[c.ronda] = Math.max(cuenta[c.ronda] ?? 0, c.posicion + 1); });
  for (const p of partidos) {
    if (porId.has(p.cruceId)) continue;
    const posicion = cuenta[p.ronda] ?? 0;
    cuenta[p.ronda] = posicion + 1;
    porId.set(p.cruceId, { id: p.cruceId, ronda: p.ronda, posicion, localId: p.localId, visitanteId: p.visitanteId });
  }
  return [...porId.values()].sort((a, b) => a.ronda - b.ronda || a.posicion - b.posicion);
}

export interface Cuadro {
  cruces: Cruce[];
  partidos: PartidoEliminacion[];
  campeon: string | null;
  /** Partidos con resultado que dejan de valer. */
  descartados: PartidoEliminacion[];
}

/**
 * Recalcula todo el cuadro desde la primera ronda, sin modificar lo recibido.
 * Conserva los cruces cuyos participantes no cambiaron y descarta el resto:
 * sirve igual para avanzar, corregir y previsualizar.
 */
export function reconstruirCuadro(cruces: Cruce[], partidos: PartidoEliminacion[], reglas: ReglasCuadro): Cuadro {
  const previos = completarCruces(cruces, partidos);
  const copia = partidos.map(p => ({ ...p }));
  const nuevosCruces: Cruce[] = [];
  const nuevosPartidos: PartidoEliminacion[] = [];
  let campeon: string | null = null;
  let ronda = 0;
  let actuales = previos.filter(c => c.ronda === 0);

  while (actuales.length > 0) {
    const ganadores: (string | null)[] = [];
    for (const cruce of actuales) {
      nuevosCruces.push(cruce);
      if (!cruce.visitanteId) { ganadores.push(cruce.localId); continue; }
      const legs = legsDe(copia, cruce.id);
      nuevosPartidos.push(...legs);
      const { ganador, empatado } = ganadorDe(legs);
      const ultimo = legs.at(-1);
      for (const l of legs) {
        l.ganadorId = l === ultimo ? ganador : null;
        // El desempate solo vale en el último partido y si el global sigue empatado
        if (l !== ultimo || !empatado) { l.desempateGanadorId = null; l.desempateTipo = null; }
      }
      ganadores.push(ganador);
    }
    if (ganadores.includes(null)) break;
    if (ganadores.length === 1) { campeon = ganadores[0]!; break; }

    ronda++;
    const total = Math.ceil(ganadores.length / 2);
    actuales = Array.from({ length: total }, (_, posicion) => {
      const localId = ganadores[posicion * 2]!;
      const visitanteId = ganadores[posicion * 2 + 1] ?? null;
      const igual = previos.find(c => c.ronda === ronda && c.localId === localId && (c.visitanteId ?? null) === visitanteId);
      if (igual) return { ...igual, posicion };
      const nuevo: Cruce = { id: nuevoId(), ronda, posicion, localId, visitanteId };
      copia.push(...generarPartidosEliminacion([nuevo], ronda, formatoDeRonda(total, reglas)));
      return nuevo;
    });
  }

  const vigentes = new Set(nuevosPartidos.map(p => p.id));
  return { cruces: nuevosCruces, partidos: nuevosPartidos, campeon, descartados: partidos.filter(p => p.jugado && !vigentes.has(p.id)) };
}

export function formatoDeRonda(numCruces: number, reglas: ReglasCuadro): FormatoCruce {
  return numCruces === 1 && reglas.final !== 'heredar' ? reglas.final : reglas.eliminacion;
}

/** Crea el cuadro a partir de los emparejamientos de la primera ronda. */
export function iniciarCuadro(emparejamientos: Emparejamiento[], reglas: ReglasCuadro): Cuadro {
  const cruces: Cruce[] = emparejamientos.map((e, posicion) => ({ id: nuevoId(), ronda: 0, posicion, localId: e.localId!, visitanteId: e.visitanteId }));
  return reconstruirCuadro(cruces, generarPartidosEliminacion(cruces, 0, formatoDeRonda(cruces.length, reglas)), reglas);
}

export function cuadroIncoherente(cruces: Cruce[], partidos: PartidoEliminacion[], campeon: string | null, reglas: ReglasCuadro): boolean {
  if (!partidos.length && !cruces.length) return false;
  const r = reconstruirCuadro(cruces, partidos, reglas);
  if (r.campeon !== (campeon || null) || r.descartados.length > 0) return true;
  const antes = new Set(completarCruces(cruces, partidos).map(c => c.id));
  return r.cruces.some(c => !antes.has(c.id));
}

const NOMBRES_RONDAS: Record<number, string> = { 2: 'Final', 4: 'Semifinales', 8: 'Cuartos de final', 16: 'Octavos de final', 32: 'Dieciseisavos' };

/** Nombre de una ronda según cuántos cruces tuvo la primera. */
export function nombreRonda(ronda: number, crucesPrimeraRonda: number): string {
  return NOMBRES_RONDAS[tamanoCuadro(crucesPrimeraRonda * 2) / 2 ** ronda] ?? `Ronda ${ronda + 1}`;
}
