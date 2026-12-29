import { nuevoId } from '../motor';
import type { Registro } from '../datos/almacen';
import type { Copia, Nube } from './cliente';

/* Sincronización de un torneo compartido. No conoce la interfaz: lee y escribe por `Puerto`. */

export interface Puerto {
  leer(id: string): Registro | null;
  escribir(r: Registro): void;
}
export type Resultado =
  | { tipo: 'al_dia' }
  | { tipo: 'conflicto'; remota: Copia }
  | { tipo: 'dejo_de_compartirse' }
  | { tipo: 'pendiente'; motivo: string };

export async function sincronizar(id: string, puerto: Puerto, nube: Nube): Promise<Resultado> {
  // Más de una vuelta solo si hubo cambios mientras se subía
  for (let intento = 0; intento < 4; intento++) {
    const r = puerto.leer(id);
    if (!r?.nube) return { tipo: 'al_dia' };
    const { idPublico, secreto, revision, enviado } = r.nube;

    if (!r.nube.pendiente) {
      const resp = await nube.leer(idPublico, revision, secreto);
      const ahora = puerto.leer(id);
      if (!ahora?.nube) return { tipo: 'al_dia' };
      if (resp.tipo === 'igual') return { tipo: 'al_dia' };
      if (resp.tipo === 'ok') {
        if (ahora.nube.pendiente) continue; // se editó mientras se consultaba
        puerto.escribir({ ...ahora, torneo: { ...resp.valor.torneo, id }, nube: { ...ahora.nube, revision: resp.valor.revision } });
        return { tipo: 'al_dia' };
      }
      return fallo(resp, ahora, puerto);
    }

    const marca = r.torneo.actualizado;
    puerto.escribir({ ...r, nube: { ...r.nube, enviado: marca } });
    const resp = await nube.guardar(idPublico, secreto, revision, r.torneo);
    const ahora = puerto.leer(id);
    if (!ahora?.nube) return { tipo: 'al_dia' };
    if (resp.tipo === 'ok') {
      const pendiente = ahora.torneo.actualizado !== marca;
      puerto.escribir({ ...ahora, nube: { ...ahora.nube, revision: resp.valor.revision, pendiente } });
      if (pendiente) continue;
      return { tipo: 'al_dia' };
    }
    if (resp.tipo === 'conflicto') {
      // Un envío anterior sí llegó y solo se perdió la respuesta: no es un conflicto real
      const propia = resp.remota.torneo.actualizado;
      if (propia === enviado || propia === marca) {
        puerto.escribir({ ...ahora, nube: { ...ahora.nube, revision: resp.remota.revision, pendiente: ahora.torneo.actualizado !== propia } });
        continue;
      }
      return { tipo: 'conflicto', remota: resp.remota };
    }
    return fallo(resp, ahora, puerto);
  }
  return { tipo: 'pendiente', motivo: 'Todavía hay cambios por subir.' };
}

function fallo(resp: { tipo: string; motivo?: string }, r: Registro, puerto: Puerto): Resultado {
  if (resp.tipo === 'no_existe' || resp.tipo === 'sin_permiso') {
    puerto.escribir({ ...r, nube: null }); // la copia local se conserva
    return { tipo: 'dejo_de_compartirse' };
  }
  return { tipo: 'pendiente', motivo: resp.motivo ?? 'Sin conexión' };
}

/** Resuelve un conflicto sin perder nada: la versión descartada queda como torneo aparte. */
export function resolverConflicto(r: Registro, remota: Copia, conservar: 'mia' | 'otra'): { principal: Registro; copia: Registro } {
  const descartada = conservar === 'mia' ? remota.torneo : r.torneo;
  const copia: Registro = {
    torneo: { ...descartada, id: nuevoId(), nombre: `${descartada.nombre} (copia)`.slice(0, 60) }, archivado: false, nube: null
  };
  const principal: Registro = conservar === 'mia'
    ? { ...r, nube: { ...r.nube!, revision: remota.revision, pendiente: true } }
    : { ...r, torneo: { ...remota.torneo, id: r.torneo.id }, nube: { ...r.nube!, revision: remota.revision, pendiente: false } };
  return { principal, copia };
}
