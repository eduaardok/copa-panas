import { completarCruces, nuevoId, type PartidoEliminacion, type PartidoGrupo } from '../motor';
import { exigir, LIMITES, VERSION, type Torneo } from './esquema';
import { PLANTILLAS_INCLUIDAS } from './plantillas';

/* Convierte un archivo de la app anterior. Solo traduce: el resultado se valida
   después con leerTorneo(), igual que cualquier otro dato externo. */

type Viejo = Record<string, any>;
const FASES: Record<string, Torneo['fase']> = {
  setup: 'preparacion', equipos: 'preparacion', grupos_config: 'preparacion',
  fase_grupos: 'grupos', clasificados: 'clasificados', eliminacion: 'eliminacion', finalizado: 'finalizado'
};

export const esDeV1 = (d: unknown): d is Viejo =>
  typeof d === 'object' && d !== null && 'partidos_grupos' in d && 'fase' in d && Array.isArray((d as Viejo).jugadores);

/** v1 no guardaba jornadas: cada partido va a la primera donde ninguno de los dos juegue. */
function asignarJornadas(partidos: Viejo[]): PartidoGrupo[] {
  const ocupadas = new Map<string, Set<number>>();
  const de = (id: string) => ocupadas.get(id) ?? ocupadas.set(id, new Set()).get(id)!;
  return partidos.map(p => {
    let jornada = 1;
    while (de(p.localId).has(jornada) || de(p.visitanteId).has(jornada)) jornada++;
    de(p.localId).add(jornada);
    de(p.visitanteId).add(jornada);
    return { id: p.id, grupoId: p.grupoId, jornada, localId: p.localId, visitanteId: p.visitanteId, golesLocal: p.golesLocal, golesVisitante: p.golesVisitante, jugado: p.jugado === true };
  });
}

export function convertirV1(d: Viejo): Torneo {
  const antiguo = d.version === undefined;
  exigir(antiguo || d.version === 2, 'El archivo es de una versión que no se reconoce');
  const competicion = antiguo ? 'mundial' : d.competicion;
  const plantilla = PLANTILLAS_INCLUIDAS[competicion === 'champions' ? 1 : 0]!;
  const cf = antiguo ? {} : d.configFormato ?? {};
  const fase = FASES[d.fase];
  exigir(fase, 'La fase del torneo no es válida');
  const partidosEliminacion: PartidoEliminacion[] = (d.partidos_eliminacion ?? []).map((p: Viejo) => ({
    id: p.id, cruceId: p.cruceId ?? `cruce_${p.id}`.slice(0, 64), ronda: p.ronda, leg: p.leg === 2 ? 2 : 1, localId: p.localId, visitanteId: p.visitanteId,
    golesLocal: p.golesLocal, golesVisitante: p.golesVisitante, jugado: p.jugado === true, ganadorId: p.ganadorId || null,
    desempateGanadorId: p.desempateGanadorId || p.penalGanadorId || null, desempateTipo: p.desempateTipo ?? null
  }));
  const cruces = (d.cruces ?? []).map((c: Viejo, i: number) => ({ id: c.id, ronda: c.ronda ?? 0, posicion: c.posicion ?? i, localId: c.localId, visitanteId: c.visitanteId ?? null }));
  const ahora = Date.now();
  const jugadores = d.jugadores.map((j: Viejo) => ({ id: j.id, nombre: String(j.nombre ?? '').slice(0, LIMITES.nombreJugador), equipo: String(j.equipo ?? '').slice(0, LIMITES.equipo) }));
  return {
    version: VERSION, id: nuevoId(), nombre: String(d.meta?.nombre || plantilla.nombre).slice(0, LIMITES.nombreTorneo), creado: ahora, actualizado: ahora,
    estilo: { ...plantilla.estilo, logo: typeof d.meta?.logo === 'string' ? d.meta.logo : '' },
    conEquipos: true, equipos: [...plantilla.equipos],
    config: { ...plantilla.config, formato: 'grupos_eliminacion', grupos: cf.grupos ?? 'unico', eliminacion: cf.eliminacion ?? 'unico', final: cf.final ?? 'heredar', penales: cf.penales !== false },
    fase, jugadores, grupos: fase === 'preparacion' ? [] : d.grupos ?? [],
    partidosGrupos: fase === 'preparacion' ? [] : asignarJornadas(d.partidos_grupos ?? []),
    clasificados: ['eliminacion', 'finalizado'].includes(fase) ? d.clasificados ?? [] : [], borradorCruces: [],
    cruces: completarCruces(cruces, partidosEliminacion), partidosEliminacion, campeon: d.campeon || null
  };
}
