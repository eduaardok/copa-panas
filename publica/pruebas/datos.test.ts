import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as T from '../src/datos/torneo';
import { leerPlantilla, leerTorneo, LIMITES, revisar, type Config, type Torneo } from '../src/datos/esquema';
import { combinarPlantillas, PLANTILLAS_INCLUIDAS } from '../src/datos/plantillas';
import { contraste, PALETAS, textoSobre, variablesDeEstilo } from '../src/datos/colores';
import { buscarEquipos } from '../src/datos/buscar';
import { crearAlmacen } from '../src/datos/almacen';
import { convertirV1, esDeV1 } from '../src/datos/importar-v1';

const base = PLANTILLAS_INCLUIDAS[2]!;
const azar = (n: number) => Math.floor(Math.random() * n);
const jugadores = (n: number) => Array.from({ length: n }, (_, i) => T.nuevoJugador(`J${i + 1}`));
export function nuevo(n: number, config: Partial<Config> = {}): Torneo {
  let t = T.crearTorneo({ ...base, config: { ...base.config, ...config } }, jugadores(n));
  if (t.config.formato === 'grupos_eliminacion') t = T.sortearGrupos(t, Math.max(1, Math.round(n / 4)));
  return T.empezar(t);
}
function jugarGrupos(t: Torneo): Torneo {
  for (const p of t.partidosGrupos) if (!p.jugado) t = T.anotarGrupo(t, p.id, { golesLocal: azar(4), golesVisitante: azar(4) });
  return t;
}
function jugarLlave(t: Torneo): Torneo {
  for (let k = 0; k < 100 && t.fase === 'eliminacion'; k++) {
    const p = t.partidosEliminacion.find(x => !x.jugado)!;
    const m = { golesLocal: azar(3), golesVisitante: azar(3) };
    const d = T.pideDesempate(t, p.id, m) ? { ganadorId: p.localId, tipo: 'penales' as const } : null;
    t = T.anotarEliminacion(t, p.id, m, d).torneo;
  }
  return t;
}
function completar(t: Torneo): Torneo {
  if (t.fase === 'grupos') t = jugarGrupos(t);
  if (T.empatadosEnLiga(t).length && !t.campeon) t = T.elegirCampeonLiga(t, T.empatadosEnLiga(t)[0]!);
  if (t.config.formato === 'grupos_eliminacion') t = T.definirClasificados(t);
  if (t.fase === 'clasificados') t = T.confirmarCruces(t);
  return jugarLlave(t);
}
const valido = (t: Torneo) => {
  const r = revisar(() => leerTorneo(JSON.parse(JSON.stringify(t))));
  expect(r.ok ? '' : r.motivo).toBe('');
  if (r.ok) expect(r.valor).toEqual(t);
};

describe('todos los formatos terminan con campeón (spec 012, SC-001)', () => {
  for (const formato of ['liga', 'eliminacion', 'grupos_eliminacion'] as const) test(formato, () => {
    for (let n = 2; n <= 32; n++) for (const modo of ['unico', 'ida_vuelta'] as const) {
      const t = completar(nuevo(n, { formato, grupos: modo, eliminacion: modo, final: 'unico' }));
      expect(t.fase, `${formato} ${n} ${modo}`).toBe('finalizado');
      expect(t.jugadores.some(j => j.id === t.campeon)).toBe(true);
      if (n % 7 === 0 || n < 6) valido(t);
      expect(JSON.stringify(t).length + LIMITES.logo).toBeLessThan(LIMITES.bytesTorneo);
    }
  });
});

test('cada paso produce un torneo válido', () => {
  let t = T.crearTorneo(base); valido(t);
  t = { ...t, jugadores: jugadores(5), config: { ...t.config, formato: 'grupos_eliminacion' } }; valido(t);
  t = T.sortearGrupos(t, 2); valido(t);
  t = T.empezar(t); valido(t);
  t = jugarGrupos(t); valido(t);
  t = T.definirClasificados(t); valido(t);
  t = T.confirmarCruces(t); valido(t);
});

test('liga: corregir recalcula al campeón y los empates se eligen', () => {
  let t = nuevo(2, { formato: 'liga' });
  const p = t.partidosGrupos[0]!;
  t = T.anotarGrupo(t, p.id, { golesLocal: 1, golesVisitante: 0 });
  expect(t.campeon).toBe(p.localId);
  t = T.anotarGrupo(t, p.id, { golesLocal: 0, golesVisitante: 2 });
  expect(t.campeon).toBe(p.visitanteId);
  t = T.anotarGrupo(t, p.id, { golesLocal: 1, golesVisitante: 1 });
  expect(t.campeon).toBe(p.visitanteId); // sigue empatado en la cima: se respeta
  t = T.anotarGrupo(t, p.id, { golesLocal: null, golesVisitante: null });
  expect([t.campeon, t.fase]).toEqual([null, 'grupos']);
  t = T.anotarGrupo(t, p.id, { golesLocal: 1, golesVisitante: 1 });
  expect(T.empatadosEnLiga(t)).toHaveLength(2);
  expect(T.elegirCampeonLiga(t, p.localId).campeon).toBe(p.localId);
});

test('corregir la primera ronda informa los partidos afectados y no modifica el original', () => {
  const t = completar(nuevo(8, { formato: 'eliminacion' }));
  const p = t.partidosEliminacion[0]!;
  const antes = JSON.stringify(t);
  const alReves = p.ganadorId === p.localId ? { golesLocal: 0, golesVisitante: 5 } : { golesLocal: 5, golesVisitante: 0 };
  const r = T.anotarEliminacion(t, p.id, alReves, null);
  expect(r.afectados).toHaveLength(2);
  expect(r.pierdeCampeon).toBe(true);
  expect(JSON.stringify(t)).toBe(antes);
  valido(r.torneo);
});

test('no se puede empezar con datos incompletos', () => {
  const con = (js: ReturnType<typeof jugadores>, extra = {}) => T.faltaParaEmpezar({ ...T.crearTorneo(base, js), ...extra });
  expect(con([])).toMatch(/al menos 2/);
  expect(con([...jugadores(2), T.nuevoJugador('')])).toMatch(/sin nombre/);
  expect(con([T.nuevoJugador('Ana'), T.nuevoJugador(' ana ')])).toMatch(/repetido/);
  expect(con(jugadores(2), { conEquipos: true })).toMatch(/Falta el equipo/);
  expect(con(jugadores(2))).toBe(null);
  const g = { ...T.crearTorneo(PLANTILLAS_INCLUIDAS[0]!, jugadores(5)), conEquipos: false };
  expect(T.faltaParaEmpezar(g)).toMatch(/grupos/);
  const s = T.sortearGrupos(g, 2);
  expect(T.faltaParaEmpezar(T.moverAGrupo(s, s.jugadores[0]!.id, null))).toMatch(/Falta asignar/);
});

test('plantillas incluidas válidas, sin marcas y renombrables', () => {
  for (const p of PLANTILLAS_INCLUIDAS) {
    expect(leerPlantilla(p)).toEqual(p);
    expect(JSON.stringify(p)).not.toMatch(/fifa|uefa|mundial|champions|libertadores/i);
  }
  const mia = { ...PLANTILLAS_INCLUIDAS[1]!, nombre: 'La Orejona del barrio' };
  const todas = combinarPlantillas([mia]);
  expect(todas).toHaveLength(PLANTILLAS_INCLUIDAS.length);
  const t = T.crearTorneo(todas[1]!);
  expect([t.nombre, t.config]).toEqual(['La Orejona del barrio', PLANTILLAS_INCLUIDAS[1]!.config]);
});

test('cualquier color conserva la legibilidad (spec 011, SC-002)', () => {
  const color = () => '#' + azar(0x1000000).toString(16).padStart(6, '0');
  for (let i = 0; i < 5000; i++) {
    const estilo = { primario: color(), secundario: color(), acento: color(), logo: '' };
    expect(contraste(textoSobre(estilo.primario), estilo.primario)).toBeGreaterThanOrEqual(4.5);
    const v = variablesDeEstilo(estilo);
    expect(contraste(v['--sobre-acento']!, v['--acento']!)).toBeGreaterThanOrEqual(4.5);
  }
});

test('los dos temas de la interfaz se leen (spec 016, FR-001 y FR-002)', () => {
  const css = readFileSync('src/ui/estilos.css', 'utf8');
  const leer = (bloque: string) => Object.fromEntries([...bloque.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,6});/g)].map(([, k, v]) => [k!, v!.length === 4 ? '#' + [...v!.slice(1)].map(c => c + c).join('') : v!]));
  const oscuro = leer(css.match(/:root \{([^}]*)\}/)![1]!);
  const claro = { ...oscuro, ...leer(css.match(/\[data-tema='claro'\] \{([^}]*)\}/)![1]!) };
  oscuro['--marca-texto'] = oscuro['--marca']!; // en el oscuro apunta al amarillo de la marca
  for (const v of [oscuro, claro]) {
    for (const fondo of ['--fondo', '--alto', '--mas-alto']) {
      for (const texto of ['--texto', '--texto-2', '--marca-texto', '--rojo', '--verde']) expect(contraste(v[texto]!, v[fondo]!), `${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const fondo of ['--fondo', '--alto']) expect(contraste(v['--linea-control']!, v[fondo]!)).toBeGreaterThanOrEqual(3);
    for (const texto of ['--tinta', '--tinta-2']) expect(contraste(v[texto]!, v['--marca']!)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(v['--rojo']!, v['--rojo-tenue']!)).toBeGreaterThanOrEqual(4.5);
  }
});

test('rechaza datos externos manipulados', () => {
  const t = completar(nuevo(4, { formato: 'grupos_eliminacion' }));
  const con = (f: (x: any) => void) => { const c = JSON.parse(JSON.stringify(t)); f(c); return revisar(() => leerTorneo(c)).ok; };
  expect(con(() => {})).toBe(true);
  expect(con(x => { x.version = 99; })).toBe(false);
  expect(con(x => { x.jugadores[0].id = '"><img src=x onerror=alert(1)>'; })).toBe(false);
  expect(con(x => { x.estilo.primario = 'red;background:url(//x)'; })).toBe(false);
  expect(con(x => { x.estilo.logo = 'https://otro.sitio/rastreo.png'; })).toBe(false);
  expect(con(x => { x.estilo.logo = 'data:image/svg+xml;base64,AAAA'; })).toBe(false);
  expect(con(x => { x.campeon = 'nadie'; })).toBe(false);
  expect(con(x => { x.campeon = null; })).toBe(false);
  expect(con(x => { x.partidosGrupos[0].golesLocal = -1; })).toBe(false);
  expect(con(x => { x.jugadores = Array(33).fill(x.jugadores[0]); })).toBe(false);
  for (const v of [null, 1, 'x', [], {}]) expect(revisar(() => leerTorneo(v)).ok).toBe(false);
});

export function memoria(): Storage {
  const m = new Map<string, string>();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() };
}
test('un torneo dañado no afecta a los demás y no se pierde (spec 010, SC-002)', () => {
  const ls = memoria();
  const a = crearAlmacen(ls);
  const t = nuevo(4, { formato: 'liga' });
  a.guardar({ torneo: t, archivado: false, nube: null });
  ls.setItem('cp3:torneo:roto', '{"torneo":');
  const r = a.cargarTodos();
  expect(r.registros.map(x => x.torneo)).toEqual([t]);
  expect(r.danados).toMatchObject([{ id: 'roto', crudo: '{"torneo":' }]);
  ls.setItem = () => { throw new Error('QuotaExceededError'); };
  expect(a.guardar(r.registros[0]!)).toBe(false);
});

test('importa torneos de la app anterior', () => {
  const v1 = {
    competicion: 'champions', meta: { nombre: 'Viejo', logo: '' }, fase: 'eliminacion', configFormato: { grupos: 'unico', eliminacion: 'unico', penales: true },  version: 2,
    jugadores: ['a', 'b', 'c', 'd'].map(id => ({ id: `id_${id}`, nombre: id, equipo: 'X' })),
    grupos: [{ id: 'g', nombre: 'Grupo A', jugadoresIds: ['id_a', 'id_b', 'id_c', 'id_d'] }],
    partidos_grupos: [['a', 'b'], ['a', 'c'], ['a', 'd'], ['b', 'c'], ['b', 'd'], ['c', 'd']].map(([l, v], i) => ({ id: `p${i}`, grupoId: 'g', localId: `id_${l}`, visitanteId: `id_${v}`, golesLocal: 1, golesVisitante: 0, jugado: true })),
    clasificados: ['id_a', 'id_b'], cruces: [{ id: 'c', ronda: 0, posicion: 0, localId: 'id_a', visitanteId: 'id_b' }],
    partidos_eliminacion: [{ id: 'e', cruceId: null, ronda: 0, localId: 'id_a', visitanteId: 'id_b', golesLocal: null, golesVisitante: null, jugado: false, ganadorId: null }], campeon: null
  };
  v1.partidos_eliminacion[0]!.cruceId = 'c' as never;
  expect(esDeV1(v1)).toBe(true);
  const t = leerTorneo(convertirV1(v1));
  expect(t.nombre).toBe('Viejo');
  expect(Math.max(...t.partidosGrupos.map(p => p.jornada))).toBeLessThanOrEqual(5);
  const p = t.partidosEliminacion[0]!;
  expect(T.anotarEliminacion(t, p.id, { golesLocal: 2, golesVisitante: 0 }, null).torneo.campeon).toBe('id_a');
  expect(revisar(() => leerTorneo(convertirV1({ ...v1, fase: 'otra' }))).ok).toBe(false);
});

describe('rediseño (spec 015)', () => {
  test('la tabla marca a los mismos que arma la llave', () => {
    for (let n = 4; n <= 32; n += 3) {
      const t = jugarGrupos(nuevo(n, { formato: 'grupos_eliminacion' }));
      const antes = T.clasificarian(t);
      expect(antes.length).toBeGreaterThanOrEqual(2);
      const armado = T.definirClasificados(t);
      expect(armado.clasificados).toEqual(antes);
      // Lo que elige el organizador se respeta al volver a los grupos
      const cambiado = T.alternarClasificado(armado, antes[0]!);
      if (cambiado.clasificados.length >= 2) expect(T.clasificarian(T.volverAGrupos(cambiado))).toEqual(cambiado.clasificados);
    }
  });
  test('las paletas listas tienen texto blanco legible', () => {
    for (const p of PALETAS) expect(contraste('#ffffff', p.colores.primario)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('buscar equipos', () => {
  const lista = ['Argentina', 'Países Bajos', 'Bélgica', 'Croacia', 'Corea del Sur', 'Arabia Saudita', 'Brasil'];
  test('ignora tildes, mayúsculas y espacios', () => {
    expect(buscarEquipos(lista, ' BELGICA ')).toEqual(['Bélgica']);
    expect(buscarEquipos(lista, 'paises b')).toEqual(['Países Bajos']);
  });
  test('primero lo que empieza igual, luego lo que lo contiene', () => {
    expect(buscarEquipos(lista, 'ar').slice(0, 2)).toEqual(['Argentina', 'Arabia Saudita']);
    expect(buscarEquipos(lista, 'sur')).toEqual(['Corea del Sur']);
  });
  test('perdona errores pequeños', () => {
    expect(buscarEquipos(lista, 'croasia')).toEqual(['Croacia']);
    expect(buscarEquipos(lista, 'arjent')).toEqual(['Argentina']);
    expect(buscarEquipos(lista, 'brazil')).toEqual(['Brasil']);
  });
  test('vacío devuelve todo y lo desconocido, nada', () => {
    expect(buscarEquipos(lista, '  ')).toEqual(lista);
    expect(buscarEquipos(lista, 'Los del barrio')).toEqual([]);
  });
});

describe('camino del campeón (spec 017)', () => {
  test('grupo, cada cruce y la final, siempre desde el lado del campeón', () => {
    for (let n = 4; n <= 32; n += 3) for (const modo of ['unico', 'ida_vuelta'] as const) {
      const t = completar(nuevo(n, { formato: 'grupos_eliminacion', eliminacion: modo, final: 'unico' }));
      const camino = T.caminoCampeon(t);
      const suyos = t.cruces.filter(c => [c.localId, c.visitanteId].includes(t.campeon));
      expect(camino).toHaveLength(1 + suyos.length);
      expect(camino[0]!.quien).toMatch(/^\d+\.º del grupo$/);
      expect(camino.at(-1)!.etapa).toMatch(/^Final/);
      for (const p of camino) if (p.marcador) {
        expect(p.marcador[0]).toBeGreaterThanOrEqual(p.marcador[1]);
        expect(p.etapa.includes('por penales')).toBe(p.marcador[0] === p.marcador[1]);
      }
    }
  });
  test('un pase directo se cuenta sin marcador', () => {
    let t = completar(nuevo(3, { formato: 'eliminacion' }));
    for (let k = 0; k < 200 && !T.caminoCampeon(t).some(p => p.quien === 'Pase directo'); k++) t = completar(nuevo(3, { formato: 'eliminacion' }));
    expect(T.caminoCampeon(t)[0]).toEqual({ etapa: 'Semifinal', quien: 'Pase directo' });
  });
  test('en una liga es el podio y el campeón va al final', () => {
    const t = completar(nuevo(6, { formato: 'liga' }));
    const camino = T.caminoCampeon(t);
    expect(camino.map(p => p.etapa)).toEqual(['3.º', '2.º', '1.º']);
    expect(camino[2]!.quien).toBe(t.jugadores.find(j => j.id === t.campeon)!.nombre);
  });
  test('sin campeón no hay camino', () => expect(T.caminoCampeon(nuevo(4, { formato: 'liga' }))).toEqual([]));
});
