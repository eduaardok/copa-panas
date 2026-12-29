import { expect, test } from 'vitest';
import { crearTorneo, nuevoJugador } from '../src/datos/torneo';
import { PLANTILLAS_INCLUIDAS } from '../src/datos/plantillas';
import type { Registro } from '../src/datos/almacen';
import type { Torneo } from '../src/datos/esquema';
import type { Nube } from '../src/nube/cliente';
import { resolverConflicto, sincronizar, type Puerto } from '../src/nube/sincronizar';

/** Nube en memoria con las mismas reglas de revisión que el servidor. */
function nubeFalsa() {
  let guardado: { torneo: Torneo; revision: number } | null = null;
  const estado = { conectada: true, perderRespuesta: false, antesDeResponder: () => {} };
  const caida = { tipo: 'sin_servicio', motivo: 'x' } as const;
  const nube: Nube = {
    async compartir(torneo) { guardado = { torneo, revision: 1 }; return { tipo: 'ok', valor: { idPublico: 'p', secreto: 's', revision: 1 } }; },
    async leer(_i, revision) {
      if (!estado.conectada) return caida;
      if (!guardado) return { tipo: 'no_existe' };
      return guardado.revision === revision ? { tipo: 'igual' } : { tipo: 'ok', valor: guardado };
    },
    async guardar(_i, _s, revision, torneo) {
      if (!estado.conectada) return caida;
      if (!guardado) return { tipo: 'no_existe' };
      if (guardado.revision !== revision) return { tipo: 'conflicto', remota: guardado };
      guardado = { torneo, revision: revision + 1 };
      estado.antesDeResponder();
      if (estado.perderRespuesta) { estado.perderRespuesta = false; return caida; }
      return { tipo: 'ok', valor: { revision: revision + 1 } };
    },
    async borrar() { guardado = null; return { tipo: 'ok', valor: null }; }
  };
  return { nube, estado, ver: () => guardado, quitar: () => { guardado = null; } };
}
let reloj = 1000;
function dispositivo(torneo: Torneo) {
  let r: Registro = { torneo, archivado: false, nube: { idPublico: 'p', secreto: 's', revision: 1, pendiente: false, enviado: 0 } };
  const puerto: Puerto = { leer: () => r, escribir: x => { r = x; } };
  const editar = (nombre: string) => { r = { ...r, torneo: { ...r.torneo, nombre, actualizado: ++reloj }, nube: { ...r.nube!, pendiente: true } }; };
  return { puerto, editar, get r() { return r; }, set r(x) { r = x; } };
}
async function escenario() {
  const t = crearTorneo(PLANTILLAS_INCLUIDAS[2]!, [nuevoJugador('A'), nuevoJugador('B')], 1);
  const n = nubeFalsa();
  await n.nube.compartir(t);
  return { n, a: dispositivo(t), b: dispositivo(t) };
}

test('un cambio llega al otro dispositivo', async () => {
  const { n, a, b } = await escenario();
  a.editar('nuevo');
  expect(await sincronizar('x', a.puerto, n.nube)).toEqual({ tipo: 'al_dia' });
  await sincronizar('x', b.puerto, n.nube);
  expect(b.r.torneo.nombre).toBe('nuevo');
  expect(a.r.nube!.pendiente).toBe(false);
});

test('sin conexión queda pendiente y se sube después', async () => {
  const { n, a } = await escenario();
  n.estado.conectada = false;
  a.editar('offline');
  expect((await sincronizar('x', a.puerto, n.nube)).tipo).toBe('pendiente');
  n.estado.conectada = true;
  await sincronizar('x', a.puerto, n.nube);
  expect(n.ver()!.torneo.nombre).toBe('offline');
});

test('un cambio hecho mientras se sube no se pierde', async () => {
  const { n, a } = await escenario();
  a.editar('uno');
  let veces = 0;
  n.estado.antesDeResponder = () => { if (veces++ === 0) a.editar('dos'); };
  await sincronizar('x', a.puerto, n.nube);
  expect(n.ver()!.torneo.nombre).toBe('dos');
});

test('perder la respuesta no crea un conflicto falso', async () => {
  const { n, a } = await escenario();
  a.editar('uno');
  n.estado.perderRespuesta = true;
  expect((await sincronizar('x', a.puerto, n.nube)).tipo).toBe('pendiente');
  a.editar('dos');
  expect(await sincronizar('x', a.puerto, n.nube)).toEqual({ tipo: 'al_dia' });
  expect(n.ver()!.torneo.nombre).toBe('dos');
});

test('un conflicto real conserva ambas versiones (spec 013, SC-002)', async () => {
  for (const conservar of ['mia', 'otra'] as const) {
    const { n, a, b } = await escenario();
    a.editar('de A');
    await sincronizar('x', a.puerto, n.nube);
    b.editar('de B');
    const res = await sincronizar('x', b.puerto, n.nube);
    if (res.tipo !== 'conflicto') throw new Error(res.tipo);
    const { principal, copia } = resolverConflicto(b.r, res.remota, conservar);
    b.r = principal;
    expect(copia.torneo.nombre).toBe(conservar === 'mia' ? 'de A (copia)' : 'de B (copia)');
    expect(copia.nube).toBe(null);
    await sincronizar('x', b.puerto, n.nube);
    expect(n.ver()!.torneo.nombre).toBe(conservar === 'mia' ? 'de B' : 'de A');
  }
});

test('si se deja de compartir, la copia local sigue', async () => {
  const { n, a } = await escenario();
  n.quitar();
  a.editar('local');
  expect(await sincronizar('x', a.puerto, n.nube)).toEqual({ tipo: 'dejo_de_compartirse' });
  expect(a.r.nube).toBe(null);
  expect(a.r.torneo.nombre).toBe('local');
});
