import { crearAlmacen, type Ajustes, type Danado, type Registro } from '../datos/almacen';
import { leerTorneo, revisar, type Plantilla, type Torneo } from '../datos/esquema';
import { convertirV1, esDeV1 } from '../datos/importar-v1';
import { combinarPlantillas } from '../datos/plantillas';
import { definirClasificados } from '../datos/torneo';
import { nuevoId } from '../motor';
import { crearNubeHttp } from '../nube/cliente';
import { resolverConflicto, sincronizar, type Puerto, type Resultado } from '../nube/sincronizar';
import { reducirLogo } from './logo';
import type { NombreIcono } from './piezas/Icono.svelte';

/* Estado de la app: lo que hay guardado más lo que la interfaz necesita recordar. */

const almacen = crearAlmacen(localStorage);
export const nube = crearNubeHttp();

const inicial = almacen.cargarTodos();
let registros = $state.raw<Registro[]>(inicial.registros);
let danados = $state.raw<Danado[]>(inicial.danados);
let propias = $state.raw<Plantilla[]>(almacen.plantillas());
let conocidos = $state.raw<string[]>(almacen.jugadores());
let ajustes = $state.raw<Ajustes>(almacen.ajustes());
let sincronia = $state.raw<Record<string, Resultado>>({});

export const datos = {
  get registros() { return registros; },
  get danados() { return danados; },
  get plantillas() { return combinarPlantillas(propias); },
  get conocidos() { return conocidos; },
  get ajustes() { return ajustes; },
  get sincronia() { return sincronia; }
};

// ── Avisos ───────────────────────────────────────────────────
export interface Aviso { id: number; texto: string; tipo: 'bien' | 'mal'; accion?: { texto: string; hacer: () => void } | undefined }
let avisoActual = $state.raw<Aviso | null>(null);
let relojAviso: ReturnType<typeof setTimeout> | undefined;
export const aviso = { get actual() { return avisoActual; } };
export function avisar(texto: string, tipo: Aviso['tipo'] = 'bien', accion?: Aviso['accion']): void {
  clearTimeout(relojAviso);
  avisoActual = { id: Date.now(), texto, tipo, accion };
  relojAviso = setTimeout(quitarAviso, accion ? 12000 : tipo === 'mal' ? 6000 : 2600);
}
export function quitarAviso(): void {
  clearTimeout(relojAviso);
  avisoActual = null;
}

// ── Diálogo de decisión ──────────────────────────────────────
export interface Opcion { valor: string; texto: string; clase?: 'peligro' | 'primario'; icono?: NombreIcono }
export interface Pregunta { titulo: string; mensaje: string; lista?: string[]; opciones: Opcion[]; cancelar?: string; responder: (v: string | null) => void }
let preguntaActual = $state.raw<Pregunta | null>(null);
export const pregunta = { get actual() { return preguntaActual; } };
/** Devuelve el valor elegido o null si se cancela. */
export function preguntar(p: Omit<Pregunta, 'responder'>): Promise<string | null> {
  preguntaActual?.responder(null);
  return new Promise(resolver => {
    const esta: Pregunta = { ...p, responder: v => { if (preguntaActual === esta) preguntaActual = null; resolver(v); } };
    preguntaActual = esta;
  });
}
export const confirmar = async (titulo: string, mensaje: string, texto: string) =>
  (await preguntar({ titulo, mensaje, opciones: [{ valor: 'si', texto, clase: 'peligro' }] })) === 'si';

// ── Torneos ──────────────────────────────────────────────────
const NO_GUARDADO = 'El cambio no se guardó: no queda espacio en este dispositivo.';

function escribir(r: Registro): boolean {
  if (!almacen.guardar(r)) {
    avisar(NO_GUARDADO, 'mal');
    return false;
  }
  registros = registros.some(x => x.torneo.id === r.torneo.id)
    ? registros.map(x => (x.torneo.id === r.torneo.id ? r : x))
    : [...registros, r];
  return true;
}
export const buscar = (id: string) => registros.find(r => r.torneo.id === id);

/** Aplica un cambio sobre lo último guardado, que pudo venir de otra pestaña. */
export function modificar(id: string, cambio: (t: Torneo) => Torneo): boolean {
  const r = almacen.cargar(id) ?? buscar(id);
  if (!r) return false;
  const torneo = cambio(r.torneo);
  if (torneo === r.torneo) return true;
  const actualizado = Math.max(Date.now(), r.torneo.actualizado + 1);
  const bien = escribir({ ...r, torneo: { ...torneo, actualizado }, nube: r.nube && { ...r.nube, pendiente: true } });
  if (bien && r.nube) programarSincronia(id);
  return bien;
}
/** Vuelve al torneo `previo` solo si nada cambió desde la acción que se deshace. */
export function deshacer(previo: Torneo): () => void {
  const marca = buscar(previo.id)?.torneo.actualizado;
  return () => {
    let vigente = false;
    const bien = modificar(previo.id, x => { vigente = x.actualizado === marca; return vigente ? previo : x; });
    if (!vigente) avisar('No se puede deshacer: el torneo cambió después.', 'mal');
    else if (bien) avisar('Resultado recuperado');
  };
}
export const agregarTorneo = (torneo: Torneo) => escribir({ torneo, archivado: false, nube: null });
export function archivar(id: string, archivado: boolean): void {
  const r = buscar(id);
  if (r) escribir({ ...r, archivado });
}
export function borrarTorneo(id: string): void {
  almacen.borrar(id);
  registros = registros.filter(r => r.torneo.id !== id);
  danados = danados.filter(d => d.id !== id);
}

// ── Plantillas, jugadores y ajustes ──────────────────────────
export function guardarPlantilla(p: Plantilla): boolean {
  const nuevas = propias.some(x => x.id === p.id) ? propias.map(x => (x.id === p.id ? p : x)) : [...propias, p];
  if (!almacen.guardarPlantillas(nuevas)) { avisar(NO_GUARDADO, 'mal'); return false; }
  propias = nuevas;
  return true;
}
/** Borra una propia o devuelve una incluida a su versión original. */
export function quitarPlantilla(id: string): void {
  propias = propias.filter(p => p.id !== id);
  almacen.guardarPlantillas(propias);
}
export const estaCambiada = (id: string) => propias.some(p => p.id === id);

export function recordarJugadores(nombres: string[]): void {
  const vistos = new Set<string>();
  conocidos = [...nombres.map(n => n.trim()), ...conocidos].filter(n => {
    const k = n.toLowerCase();
    return k && !vistos.has(k) && vistos.add(k);
  });
  almacen.guardarJugadores(conocidos);
}
export function olvidarJugador(nombre: string): void {
  conocidos = conocidos.filter(n => n !== nombre);
  almacen.guardarJugadores(conocidos);
}
export function cambiarTema(tema: Ajustes['tema']): void {
  ajustes = { tema };
  almacen.guardarAjustes(ajustes);
}

// ── Archivos ─────────────────────────────────────────────────
export function descargar(contenido: string, nombre: string): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const exportar = (t: Torneo) =>
  descargar(JSON.stringify(t, null, 2), `${(t.nombre || 'torneo').replace(/[^\p{L}\p{N}]+/gu, '_')}.json`);

/** Importa como torneo nuevo; nunca reemplaza otro. Devuelve su id. */
export async function importar(archivo: File): Promise<string | null> {
  let d: unknown;
  try {
    d = JSON.parse(await archivo.text());
  } catch {
    avisar('El archivo no contiene un torneo.', 'mal');
    return null;
  }
  let candidato = d;
  if (esDeV1(d)) {
    const c = revisar(() => convertirV1(d));
    if (!c.ok) { avisar(c.motivo, 'mal'); return null; }
    const logo = c.valor.estilo.logo;
    candidato = { ...c.valor, estilo: { ...c.valor.estilo, logo: /^data:image\/[a-z0-9.+-]+;base64,/i.test(logo) ? await reducirLogo(logo).catch(() => '') : '' } };
  }
  const r = revisar(() => leerTorneo(candidato));
  if (!r.ok) { avisar(r.motivo, 'mal'); return null; }
  let torneo: Torneo = { ...r.valor, id: buscar(r.valor.id) ? nuevoId() : r.valor.id };
  if (torneo.fase === 'clasificados' && torneo.borradorCruces.length === 0) torneo = definirClasificados(torneo);
  if (!agregarTorneo(torneo)) return null;
  avisar('Torneo importado');
  return torneo.id;
}

// ── Compartir ────────────────────────────────────────────────
const puerto: Puerto = { leer: id => almacen.cargar(id), escribir };
const relojes = new Map<string, ReturnType<typeof setTimeout>>();

function programarSincronia(id: string): void {
  clearTimeout(relojes.get(id));
  relojes.set(id, setTimeout(() => void sincronizarTorneo(id), 700));
}
const enCurso = new Set<string>();
export async function sincronizarTorneo(id: string): Promise<void> {
  if (enCurso.has(id)) { programarSincronia(id); return; }
  enCurso.add(id);
  try {
    const hacer = () => sincronizar(id, puerto, nube);
    // Con dos pestañas abiertas, solo una sincroniza a la vez
    const res = navigator.locks ? await navigator.locks.request(`cp3-${id}`, hacer) : await hacer();
    sincronia = { ...sincronia, [id]: res };
    if (res.tipo === 'dejo_de_compartirse') avisar('Este torneo dejó de compartirse. Tu copia sigue en este dispositivo.', 'mal');
    if (res.tipo === 'conflicto' && !preguntaActual) await preguntarConflicto(id, res);
  } finally {
    enCurso.delete(id);
  }
}
async function preguntarConflicto(id: string, res: Extract<Resultado, { tipo: 'conflicto' }>): Promise<void> {
  const nombre = buscar(id)?.torneo.nombre ?? 'Este torneo';
  const v = await preguntar({
    titulo: 'Hay dos versiones',
    mensaje: `"${nombre}" se editó a la vez en otro dispositivo. Elige cuál sigue compartida. La otra queda como copia en Mis torneos.`,
    opciones: [{ valor: 'mia', texto: 'Seguir con la mía', clase: 'primario' }, { valor: 'otra', texto: 'Usar la del otro dispositivo' }],
    cancelar: 'Decidir después'
  });
  const r = almacen.cargar(id);
  if (!v || !r?.nube) return;
  const { principal, copia } = resolverConflicto(r, res.remota, v as 'mia' | 'otra');
  // Primero la copia: si no cabe, no se descarta nada
  if (!escribir(copia) || !escribir(principal)) return;
  sincronia = { ...sincronia, [id]: { tipo: 'al_dia' } };
  programarSincronia(id);
}

export async function compartir(id: string): Promise<boolean> {
  const r = buscar(id);
  if (!r) return false;
  const marca = r.torneo.actualizado;
  const res = await nube.compartir(r.torneo);
  if (res.tipo !== 'ok') { avisar(res.tipo === 'sin_servicio' ? res.motivo : 'No se pudo compartir.', 'mal'); return false; }
  const ahora = almacen.cargar(id) ?? r;
  const pendiente = ahora.torneo.actualizado !== marca;
  const bien = escribir({ ...ahora, nube: { ...res.valor, pendiente, enviado: marca } });
  if (pendiente) programarSincronia(id);
  return bien;
}
export async function dejarDeCompartir(id: string): Promise<boolean> {
  const r = buscar(id);
  if (!r?.nube) return true;
  const res = await nube.borrar(r.nube.idPublico, r.nube.secreto);
  if (res.tipo === 'sin_servicio') { avisar(`${res.motivo} Los enlaces siguen activos.`, 'mal'); return false; }
  const ahora = almacen.cargar(id) ?? r;
  return escribir({ ...ahora, nube: null });
}
/** Agrega a este dispositivo un torneo recibido por enlace de edición. */
export async function abrirEnlaceEdicion(idPublico: string, secreto: string): Promise<{ id: string } | { motivo: string }> {
  const ya = registros.find(r => r.nube?.idPublico === idPublico);
  if (ya) return { id: ya.torneo.id };
  const res = await nube.leer(idPublico, undefined, secreto);
  if (res.tipo === 'sin_servicio') return { motivo: res.motivo };
  if (res.tipo !== 'ok') return { motivo: 'El enlace no es válido o el torneo dejó de compartirse.' };
  const { torneo, revision } = res.valor;
  const id = buscar(torneo.id) ? nuevoId() : torneo.id;
  const bien = escribir({ torneo: { ...torneo, id }, archivado: false, nube: { idPublico, secreto, revision, pendiente: false, enviado: 0 } });
  return bien ? { id } : { motivo: NO_GUARDADO };
}

export function sincronizarPendientes(): void {
  for (const r of registros) if (r.nube?.pendiente) void sincronizarTorneo(r.torneo.id);
}

/** Conecta con otras pestañas y con los cambios de conexión. Devuelve cómo desconectar. */
export function iniciar(): () => void {
  const alGuardarOtra = (e: StorageEvent) => {
    if (e.key === null || almacen.esClaveDeTorneo(e.key)) ({ registros, danados } = almacen.cargarTodos());
    else { propias = almacen.plantillas(); conocidos = almacen.jugadores(); ajustes = almacen.ajustes(); }
  };
  const alVolver = () => { if (document.visibilityState === 'visible') sincronizarPendientes(); };
  addEventListener('storage', alGuardarOtra);
  addEventListener('online', sincronizarPendientes);
  document.addEventListener('visibilitychange', alVolver);
  sincronizarPendientes();
  return () => {
    removeEventListener('storage', alGuardarOtra);
    removeEventListener('online', sincronizarPendientes);
    document.removeEventListener('visibilitychange', alVolver);
  };
}
