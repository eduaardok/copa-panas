import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarScripts } from './cargar.mjs';

const { validarTorneo } = cargarScripts(['validacion.js'], ['validarTorneo']);
const OPC = { competiciones: ['mundial', 'champions'], competicionAntigua: 'mundial', version: 2 };
const validar = d => validarTorneo(d, OPC);

const base = () => ({
  version: 2, competicion: 'mundial', configFormato: { grupos: 'unico', eliminacion: 'unico', final: 'heredar', penales: true },
  meta: { nombre: 'Copa', logo: '', tema: 'dark' },
  jugadores: [{ id: 'a', nombre: 'A', equipo: 'X' }, { id: 'b', nombre: 'B', equipo: 'Y' }],
  grupos: [{ id: 'g', nombre: 'Grupo A', jugadoresIds: ['a', 'b'] }],
  partidos_grupos: [{ id: 'p', grupoId: 'g', localId: 'a', visitanteId: 'b', golesLocal: 1, golesVisitante: 0, jugado: true, vuelta: false }],
  clasificados: ['a', 'b'], cruces: [{ id: 'c', ronda: 0, posicion: 0, localId: 'a', visitanteId: 'b' }],
  partidos_eliminacion: [{ id: 'e', cruceId: 'c', ronda: 0, leg: 1, localId: 'a', visitanteId: 'b', golesLocal: 2, golesVisitante: 1, ganadorId: 'a', desempateGanadorId: null, desempateTipo: null, jugado: true }],
  campeon: 'a', fase: 'finalizado'
});

test('acepta un torneo completo sin alterarlo', () => {
  const r = validar(base());
  assert.equal(r.ok, true, r.motivo);
  assert.deepEqual(r.torneo, base());
});

test('acepta el esquema original, sin versión y con penalGanadorId', () => {
  const d = base();
  delete d.version; delete d.competicion; delete d.configFormato; delete d.partidos_grupos[0].vuelta;
  const p = d.partidos_eliminacion[0];
  delete p.leg; delete p.desempateGanadorId; delete p.desempateTipo;
  Object.assign(p, { golesLocal: 1, penalGanadorId: 'b', ganadorId: 'b' });
  d.campeon = 'b';
  const r = validar(d);
  assert.equal(r.ok, true, r.motivo);
  assert.equal(r.torneo.competicion, 'mundial');
  assert.equal(r.torneo.partidos_eliminacion[0].desempateGanadorId, 'b');
  assert.equal(r.torneo.partidos_eliminacion[0].desempateTipo, 'penales');
});

test('acepta rondas posteriores de la primera versión, guardadas sin cruce', () => {
  const d = base();
  d.partidos_eliminacion[0].cruceId = null;
  const r = validar(d);
  assert.equal(r.ok, true, r.motivo);
  assert.equal(r.torneo.partidos_eliminacion[0].cruceId, 'cruce_e');
});

test('acepta un torneo recién creado, sin jugadores', () => {
  assert.equal(validar({ ...base(), fase: 'setup', jugadores: [], grupos: [], partidos_grupos: [], clasificados: [], cruces: [], partidos_eliminacion: [], campeon: null }).ok, true);
});

const con = f => { const d = base(); f(d); return d; };
const malos = {
  nulo: null, lista: [], texto: 'hola', numero: 4, vacio: {},
  'competición desconocida': con(d => { d.competicion = 'libertadores'; }),
  'competición heredada de Object': con(d => { d.competicion = 'constructor'; }),
  'versión futura': con(d => { d.version = 3; }),
  'fase inventada': con(d => { d.fase = 'x'; }),
  'sin formato': con(d => { d.configFormato = null; }),
  'id con HTML': con(d => { d.partidos_grupos[0].id = 'p"><img src=x onerror=alert(1)>'; }),
  'jugador inexistente': con(d => { d.partidos_grupos[0].localId = 'z'; }),
  'jugador repetido': con(d => { d.jugadores[1].id = 'a'; }),
  'marcador con texto': con(d => { d.partidos_grupos[0].golesLocal = '<b>1</b>'; }),
  'marcador negativo': con(d => { d.partidos_eliminacion[0].golesLocal = -1; }),
  'logo externo': con(d => { d.meta.logo = 'https://ejemplo.test/x.png'; }),
  'logo javascript': con(d => { d.meta.logo = 'javascript:alert(1)'; }),
  'ganador ajeno': con(d => { d.jugadores.push({ id: 'c', nombre: 'C', equipo: '' }); d.partidos_eliminacion[0].ganadorId = 'c'; }),
  'finalizado sin campeón': con(d => { d.campeon = null; }),
  'eliminación sin partidos': con(d => { d.partidos_eliminacion = []; }),
  'demasiados jugadores': con(d => { d.jugadores = Array.from({ length: 33 }, (_, i) => ({ id: `j${i}`, nombre: 'N', equipo: '' })); }),
  'nombre que no es texto': con(d => { d.jugadores[0].nombre = { toString: 1 }; })
};
for (const [nombre, d] of Object.entries(malos)) {
  test(`rechaza: ${nombre}`, () => {
    const r = validar(d);
    assert.equal(r.ok, false);
    assert.ok(r.motivo.length > 5);
  });
}

test('descarta los campos desconocidos', () => {
  const r = validar({ ...base(), extra: '<script>', __proto__: { x: 1 } });
  assert.equal(r.ok, true);
  assert.equal('extra' in r.torneo, false);
});
