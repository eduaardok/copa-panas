import { leerTorneo, LIMITES, revisar } from '../src/datos/esquema';
import { nuevoId } from '../src/motor/ids';

/* API para compartir torneos. Solo guarda, lee y borra: las reglas viven en la app (Principio I). */

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  LIMITE_CREAR: RateLimit;
  LIMITE_ESCRIBIR: RateLimit;
  LIMITE_LEER: RateLimit;
}
const DIA = 86_400_000;
const DIAS_SIN_USO = 180;
const RUTA = /^\/api\/torneos(?:\/([a-z0-9]{16}))?$/;

const responder = (estado: number, cuerpo: unknown, cabeceras: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', ...cabeceras }
  });
const error = (estado: number, motivo: string) => responder(estado, { error: motivo });

async function huella(texto: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
/** Compara sin revelar por tiempo en qué carácter difieren. */
function iguales(a: string, b: string): boolean {
  let d = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

/** Lee el cuerpo cortando al superar el límite, sin confiar en content-length. */
async function leerCuerpo(req: Request): Promise<Record<string, unknown> | null | 'grande'> {
  const max = LIMITES.bytesTorneo + 1024;
  const lector = req.body?.getReader();
  if (!lector) return null;
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) { await lector.cancel(); return 'grande'; }
    partes.push(value);
  }
  const todo = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) { todo.set(p, pos); pos += p.byteLength; }
  try {
    const d: unknown = JSON.parse(new TextDecoder().decode(todo));
    return typeof d === 'object' && d !== null ? (d as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

interface Fila { secreto_hash: string; datos: string; revision: number; usado: number }

async function atender(req: Request, env: Env, url: URL): Promise<Response> {
  const ruta = RUTA.exec(url.pathname);
  if (!ruta) return error(404, 'No existe');
  // Solo la propia app puede escribir desde un navegador
  const origen = req.headers.get('origin');
  if (origen && origen !== url.origin) return error(403, 'Origen no permitido');

  const quien = req.headers.get('cf-connecting-ip') ?? 'local';
  const id = ruta[1];
  const limite = req.method === 'GET' ? env.LIMITE_LEER : req.method === 'POST' ? env.LIMITE_CREAR : env.LIMITE_ESCRIBIR;
  if (!(await limite.limit({ key: quien })).success) return error(429, 'Demasiados intentos');

  if (!id) return req.method === 'POST' ? crear(req, env) : error(405, 'Método no permitido');

  const fila = await env.DB.prepare('SELECT secreto_hash, datos, revision, usado FROM torneos WHERE id = ?').bind(id).first<Fila>();
  if (!fila) return error(404, 'No existe');
  const secreto = /^Bearer ([a-z0-9]{32})$/.exec(req.headers.get('authorization') ?? '')?.[1];
  const autorizado = secreto !== undefined && iguales(await huella(secreto), fila.secreto_hash);
  if (!autorizado && (req.method !== 'GET' || req.headers.has('authorization'))) return error(403, 'Sin permiso');

  switch (req.method) {
    case 'GET': {
      // Las visitas también cuentan como uso, con una escritura al día como máximo
      if (Date.now() - fila.usado > DIA) await env.DB.prepare('UPDATE torneos SET usado = ? WHERE id = ?').bind(Date.now(), id).run();
      const etag = `"${fila.revision}"`;
      if (req.headers.get('if-none-match')?.replace(/^W\//, '') === etag) return new Response(null, { status: 304, headers: { etag, 'cache-control': 'no-store' } });
      return copia(200, fila, { etag });
    }
    case 'PUT': return actualizar(req, env, id);
    case 'DELETE':
      await env.DB.prepare('DELETE FROM torneos WHERE id = ?').bind(id).run();
      return responder(200, { borrado: true });
    default: return error(405, 'Método no permitido');
  }
}

const copia = (estado: number, f: Pick<Fila, 'datos' | 'revision'>, cabeceras = {}) =>
  responder(estado, { torneo: JSON.parse(f.datos), revision: f.revision }, cabeceras);

async function crear(req: Request, env: Env): Promise<Response> {
  const cuerpo = await leerCuerpo(req);
  if (cuerpo === 'grande') return error(413, 'El torneo es demasiado grande');
  const r = revisar(() => leerTorneo(cuerpo?.torneo));
  if (!r.ok) return error(400, r.motivo);
  const id = nuevoId(16);
  const secreto = nuevoId(32);
  const ahora = Date.now();
  await env.DB.prepare('INSERT INTO torneos (id, secreto_hash, datos, revision, creado, usado) VALUES (?, ?, ?, 1, ?, ?)')
    .bind(id, await huella(secreto), JSON.stringify(r.valor), ahora, ahora).run();
  return responder(201, { id, secreto, revision: 1 });
}

async function actualizar(req: Request, env: Env, id: string): Promise<Response> {
  const cuerpo = await leerCuerpo(req);
  if (cuerpo === 'grande') return error(413, 'El torneo es demasiado grande');
  const r = revisar(() => leerTorneo(cuerpo?.torneo));
  if (!r.ok) return error(400, r.motivo);
  const revision = cuerpo?.revision;
  if (!Number.isInteger(revision)) return error(400, 'Falta la revisión');
  // La condición va en la misma sentencia: dos escrituras simultáneas no pueden pasar ambas
  const hecho = await env.DB.prepare('UPDATE torneos SET datos = ?, revision = revision + 1, usado = ? WHERE id = ? AND revision = ?')
    .bind(JSON.stringify(r.valor), Date.now(), id, revision).run();
  if (hecho.meta.changes > 0) return responder(200, { revision: (revision as number) + 1 });
  const actual = await env.DB.prepare('SELECT datos, revision FROM torneos WHERE id = ?').bind(id).first<Fila>();
  return actual ? copia(409, actual) : error(404, 'No existe');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await atender(req, env, url);
    } catch (e) {
      console.error('Fallo de la API', e instanceof Error ? e.message : e);
      return error(500, 'Error del servicio');
    }
  },
  async scheduled(_evento, env) {
    await env.DB.prepare('DELETE FROM torneos WHERE usado < ?').bind(Date.now() - DIAS_SIN_USO * DIA).run();
  }
} satisfies ExportedHandler<Env>;
