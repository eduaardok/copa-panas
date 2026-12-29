import { leerTorneo, revisar, type Torneo } from '../datos/esquema';

/* Única puerta a la nube (D7): cambiar de proveedor solo exige otra implementación de Nube. */

export interface Copia { torneo: Torneo; revision: number }
export type Respuesta<T> =
  | { tipo: 'ok'; valor: T }
  | { tipo: 'igual' }
  | { tipo: 'conflicto'; remota: Copia }
  | { tipo: 'no_existe' }
  | { tipo: 'sin_permiso' }
  | { tipo: 'sin_servicio'; motivo: string };

export interface Nube {
  compartir(torneo: Torneo): Promise<Respuesta<{ idPublico: string; secreto: string; revision: number }>>;
  leer(idPublico: string, revision?: number, secreto?: string): Promise<Respuesta<Copia>>;
  guardar(idPublico: string, secreto: string, revision: number, torneo: Torneo): Promise<Respuesta<{ revision: number }>>;
  borrar(idPublico: string, secreto: string): Promise<Respuesta<null>>;
}

const NO_DISPONIBLE = 'No se pudo conectar. Revisa tu conexión.';

export function crearNubeHttp(base = '/api', pedir: typeof fetch = (...a) => fetch(...a)): Nube {
  async function llamar<T>(ruta: string, init: RequestInit, leer: (d: any) => T): Promise<Respuesta<T>> {
    let r: Response;
    try {
      r = await pedir(base + ruta, { ...init, cache: 'no-store' });
    } catch {
      return { tipo: 'sin_servicio', motivo: NO_DISPONIBLE };
    }
    if (r.status === 304) return { tipo: 'igual' };
    // Un alojamiento sin servidor responde con la página de la app, no con JSON
    const esJson = r.headers.get('content-type')?.includes('application/json');
    if (r.status === 404 && esJson) return { tipo: 'no_existe' };
    if (r.status === 403) return { tipo: 'sin_permiso' };
    if (r.status === 429) return { tipo: 'sin_servicio', motivo: 'Demasiados intentos. Espera un minuto.' };
    if (!esJson || (!r.ok && r.status !== 409)) return { tipo: 'sin_servicio', motivo: 'El servicio para compartir no está disponible.' };
    try {
      const d: unknown = await r.json();
      if (r.status === 409) return { tipo: 'conflicto', remota: leerCopia(d) };
      return { tipo: 'ok', valor: leer(d) };
    } catch {
      return { tipo: 'sin_servicio', motivo: 'La respuesta del servicio no es válida.' };
    }
  }
  function leerCopia(d: any): Copia {
    const r = revisar(() => leerTorneo(d.torneo));
    if (!r.ok || !Number.isInteger(d.revision)) throw new Error();
    return { torneo: r.valor, revision: d.revision };
  }
  const permiso = (secreto: string) => ({ authorization: `Bearer ${secreto}` });
  const json = { 'content-type': 'application/json' };

  return {
    compartir: torneo => llamar('/torneos', { method: 'POST', headers: json, body: JSON.stringify({ torneo }) },
      d => ({ idPublico: String(d.id), secreto: String(d.secreto), revision: Number(d.revision) })),
    leer: (id, revision, secreto) => llamar(`/torneos/${id}`, {
      headers: { ...(revision === undefined ? {} : { 'if-none-match': `"${revision}"` }), ...(secreto ? permiso(secreto) : {}) }
    }, leerCopia),
    guardar: (id, secreto, revision, torneo) => llamar(`/torneos/${id}`, { method: 'PUT', headers: { ...json, ...permiso(secreto) }, body: JSON.stringify({ revision, torneo }) },
      d => ({ revision: Number(d.revision) })),
    borrar: (id, secreto) => llamar(`/torneos/${id}`, { method: 'DELETE', headers: permiso(secreto) }, () => null)
  };
}
