import { leerPlantilla, leerTorneo, revisar, type Plantilla, type Revision, type Torneo } from './esquema';

/* Guardado local. Un registro por torneo: un fallo en uno no afecta a los demás (D1). */

export interface EnlaceNube {
  idPublico: string;
  secreto: string;
  revision: number;
  /** Hay cambios locales sin subir. */
  pendiente: boolean;
  /** Marca del último torneo enviado, por si se perdió la respuesta. */
  enviado: number;
}
export interface Registro { torneo: Torneo; archivado: boolean; nube: EnlaceNube | null }
export interface Danado { id: string; motivo: string; crudo: string }
export interface Ajustes { tema: 'oscuro' | 'claro' | 'sistema' }

const PREFIJO = 'cp3:torneo:';
const CLAVE = { plantillas: 'cp3:plantillas', jugadores: 'cp3:jugadores', ajustes: 'cp3:ajustes' } as const;
export type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

function leerRegistro(crudo: string): Revision<Registro> {
  return revisar(() => {
    const d: unknown = JSON.parse(crudo);
    if (!esObjeto(d)) throw new Error();
    const n = esObjeto(d.nube) ? d.nube : null;
    const valido = n && /^[a-z0-9]{16}$/.test(String(n.idPublico)) && /^[a-z0-9]{32}$/.test(String(n.secreto)) && Number.isInteger(n.revision);
    return {
      torneo: leerTorneo(d.torneo), archivado: d.archivado === true,
      nube: valido ? { idPublico: String(n.idPublico), secreto: String(n.secreto), revision: Number(n.revision), pendiente: n.pendiente === true, enviado: Number(n.enviado) || 0 } : null
    };
  }, 'Los datos guardados están dañados');
}

export function crearAlmacen(ls: Almacen) {
  const guardar = (clave: string, valor: unknown): boolean => {
    try {
      ls.setItem(clave, JSON.stringify(valor));
      return true;
    } catch {
      return false; // sin espacio o almacenamiento bloqueado
    }
  };
  const leerLista = <T>(clave: string, leer: (v: unknown) => T): T[] => {
    try {
      const d: unknown = JSON.parse(ls.getItem(clave) ?? '[]');
      if (!Array.isArray(d)) return [];
      return d.flatMap(x => {
        const r = revisar(() => leer(x));
        return r.ok ? [r.valor] : [];
      });
    } catch {
      return [];
    }
  };

  return {
    esClaveDeTorneo: (clave: string | null) => clave?.startsWith(PREFIJO) ?? false,
    cargarTodos(): { registros: Registro[]; danados: Danado[] } {
      const registros: Registro[] = [];
      const danados: Danado[] = [];
      for (let i = 0; i < ls.length; i++) {
        const clave = ls.key(i);
        if (!clave?.startsWith(PREFIJO)) continue;
        const crudo = ls.getItem(clave) ?? '';
        const r = leerRegistro(crudo);
        if (r.ok) registros.push(r.valor);
        else danados.push({ id: clave.slice(PREFIJO.length), motivo: r.motivo, crudo });
      }
      return { registros, danados };
    },
    cargar(id: string): Registro | null {
      const crudo = ls.getItem(PREFIJO + id);
      const r = crudo === null ? null : leerRegistro(crudo);
      return r?.ok ? r.valor : null;
    },
    guardar: (r: Registro) => guardar(PREFIJO + r.torneo.id, r),
    borrar: (id: string) => ls.removeItem(PREFIJO + id),

    plantillas: () => leerLista<Plantilla>(CLAVE.plantillas, leerPlantilla),
    guardarPlantillas: (p: Plantilla[]) => guardar(CLAVE.plantillas, p),

    /** Nombres usados antes. Solo locales: nunca se suben (D4). */
    jugadores: () => leerLista<string>(CLAVE.jugadores, v => {
      if (typeof v !== 'string') throw new Error();
      return v.slice(0, 40);
    }),
    guardarJugadores: (j: string[]) => guardar(CLAVE.jugadores, j.slice(0, 300)),

    ajustes(): Ajustes {
      try {
        const { tema } = JSON.parse(ls.getItem(CLAVE.ajustes) ?? '{}') as Ajustes;
        return { tema: tema === 'claro' || tema === 'oscuro' ? tema : 'sistema' };
      } catch {
        return { tema: 'sistema' };
      }
    },
    guardarAjustes: (a: Ajustes) => guardar(CLAVE.ajustes, a)
  };
}
export type AlmacenLocal = ReturnType<typeof crearAlmacen>;
