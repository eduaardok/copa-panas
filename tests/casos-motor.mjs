// Casos del motor, independientes de la interfaz y de cómo se cargue el motor.
// La versión pública ejecuta estos mismos casos contra su propio motor.

const J = n => Array.from({ length: n }, (_, i) => `j${i + 1}`);
const partido = (localId, visitanteId, golesLocal, golesVisitante) =>
  ({ localId, visitanteId, golesLocal, golesVisitante, jugado: true });

function azar(semilla) {
  let s = semilla;
  return max => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor((s / 2147483648) * max); };
}

export function definirCasosMotor(motor, test, assert) {
  const FORMATOS = {
    unico: { eliminacion: 'unico', final: 'heredar', penales: true },
    idaVuelta: { eliminacion: 'ida_vuelta', final: 'heredar', penales: true },
    champions: { eliminacion: 'ida_vuelta', final: 'unico', penales: true }
  };

  const iniciar = (n, formato) => {
    const cruces = motor.proponerCruces(J(n)).map((c, posicion) => ({ id: `c${posicion}`, ronda: 0, posicion, ...c }));
    const reales = cruces.filter(c => c.visitanteId);
    const tipo = cruces.length === 1 && formato.final !== 'heredar' ? formato.final : formato.eliminacion;
    return motor.reconstruirCuadro(cruces, motor.generarPartidosEliminacion(reales, 0, tipo), formato);
  };

  const jugar = (cuadro, formato, rnd) => {
    let c = cuadro;
    for (let i = 0; i < 200; i++) {
      const p = c.partidos.find(x => !x.jugado);
      if (!p) break;
      const partidos = c.partidos.map(x => {
        if (x.id !== p.id) return x;
        return { ...x, golesLocal: rnd(4), golesVisitante: rnd(4), jugado: true,
          desempateGanadorId: rnd(2) ? x.localId : x.visitanteId, desempateTipo: 'penales' };
      });
      c = motor.reconstruirCuadro(c.cruces, partidos, formato);
    }
    return c;
  };

  const comprobar = (c, n) => {
    assert.ok(c.campeon, 'debe haber campeón');
    const perdedores = new Set();
    c.cruces.filter(x => x.visitanteId).forEach(x => {
      const legs = c.partidos.filter(p => p.cruceId === x.id);
      const g = legs[legs.length - 1].ganadorId;
      assert.ok(g === x.localId || g === x.visitanteId);
      const perdedor = g === x.localId ? x.visitanteId : x.localId;
      assert.ok(!perdedores.has(perdedor), 'nadie pierde dos veces');
      perdedores.add(perdedor);
    });
    J(n).filter(id => id !== c.campeon).forEach(id => assert.ok(perdedores.has(id), `${id} desapareció sin perder`));
    assert.equal(perdedores.size, n - 1);
  };

  test('de 2 a 32 clasificados nadie desaparece, en todos los formatos', () => {
    const rnd = azar(7);
    for (const f of Object.values(FORMATOS)) {
      for (let n = 2; n <= 32; n++) for (let r = 0; r < 5; r++) comprobar(jugar(iniciar(n, f), f, rnd), n);
    }
  });

  test('5 clasificados: un cruce y tres pases para los mejores', () => {
    const c = motor.proponerCruces(J(5));
    assert.deepEqual(c.filter(x => !x.visitanteId).map(x => x.localId).sort(), ['j1', 'j2', 'j3']);
    assert.deepEqual(c.filter(x => x.visitanteId).map(x => [x.localId, x.visitanteId]), [['j4', 'j5']]);
  });

  test('8 clasificados: sin pases y los dos mejores solo se cruzan en la final', () => {
    const c = motor.proponerCruces(J(8));
    assert.ok(c.every(x => x.visitanteId));
    const pos = id => c.findIndex(x => x.localId === id || x.visitanteId === id);
    assert.notEqual(pos('j1') < 2, pos('j2') < 2);
  });

  test('validarCruces rechaza repetidos, ausentes, incompletos y cantidad errónea', () => {
    const ids = J(6);
    const ok = motor.proponerCruces(ids);
    assert.equal(motor.validarCruces(ok, ids).valido, true);
    const cambiar = (i, x) => ok.map((c, k) => (k === i ? { ...c, ...x } : c));
    assert.equal(motor.validarCruces(cambiar(0, { localId: ok[1].localId }), ids).motivo, 'repetido');
    assert.equal(motor.validarCruces(cambiar(0, { localId: null }), ids).motivo, 'incompleto');
    const conRival = ok.findIndex(c => c.visitanteId);
    assert.equal(motor.validarCruces(cambiar(conRival, { visitanteId: null }), ids).motivo, 'ausente');
    assert.equal(motor.validarCruces(ok.slice(1), ids).motivo, 'cantidad');
  });

  const torneoDe8 = formato => jugar(iniciar(8, formato), formato, azar(3));
  const corregir = (c, id, cambios, formato) =>
    motor.reconstruirCuadro(c.cruces, c.partidos.map(p => (p.id === id ? { ...p, ...cambios } : p)), formato);

  test('corregir un cuarto borra solo su semifinal y la final', () => {
    const f = FORMATOS.unico;
    const c = torneoDe8(f);
    const cuarto = c.partidos.find(p => p.ronda === 0 && c.cruces.find(x => x.id === p.cruceId).posicion === 0);
    const pierdeLocal = cuarto.ganadorId === cuarto.localId;
    const r = corregir(c, cuarto.id, { golesLocal: pierdeLocal ? 0 : 5, golesVisitante: pierdeLocal ? 5 : 0 }, f);
    assert.equal(r.campeon, null);
    assert.deepEqual(r.descartados.map(p => p.ronda).sort(), [1, 2]);
    assert.equal(r.partidos.filter(p => p.ronda === 1 && p.jugado).length, 1, 'la otra semifinal se conserva');
    comprobar(jugar(r, f, azar(9)), 8);
  });

  test('corregir el marcador sin cambiar al ganador conserva todo', () => {
    const f = FORMATOS.unico;
    const c = torneoDe8(f);
    const p = c.partidos[0];
    const l = p.ganadorId === p.localId;
    const r = corregir(c, p.id, { golesLocal: l ? 9 : 0, golesVisitante: l ? 0 : 9 }, f);
    assert.equal(r.descartados.length, 0);
    assert.equal(r.campeon, c.campeon);
  });

  test('corregir la ida y empatar el global deja el cruce sin resolver', () => {
    const f = FORMATOS.idaVuelta;
    let c = iniciar(4, f);
    const [ida, vuelta] = c.partidos.filter(p => p.cruceId === c.partidos[0].cruceId);
    c = corregir(c, ida.id, { golesLocal: 2, golesVisitante: 0, jugado: true }, f);
    c = corregir(c, vuelta.id, { golesLocal: 1, golesVisitante: 1, jugado: true }, f);
    assert.equal(c.partidos.find(p => p.id === vuelta.id).ganadorId, ida.localId);
    c = corregir(c, ida.id, { golesLocal: 1, golesVisitante: 1 }, f);
    assert.equal(c.partidos.find(p => p.id === vuelta.id).ganadorId, null);
  });

  test('un desempate guardado se elimina si el global deja de estar empatado', () => {
    const f = FORMATOS.unico;
    let c = iniciar(2, f);
    const p = c.partidos[0];
    c = corregir(c, p.id, { golesLocal: 1, golesVisitante: 1, jugado: true, desempateGanadorId: p.visitanteId, desempateTipo: 'penales' }, f);
    assert.equal(c.campeon, p.visitanteId);
    c = corregir(c, p.id, { golesLocal: 2 }, f);
    assert.equal(c.campeon, p.localId);
    assert.equal(c.partidos[0].desempateGanadorId, null);
  });

  test('no modifica los datos recibidos', () => {
    const c = torneoDe8(FORMATOS.unico);
    const antes = JSON.stringify([c.cruces, c.partidos]);
    corregir(c, c.partidos[0].id, { golesLocal: 9, golesVisitante: 0 }, FORMATOS.unico);
    assert.equal(JSON.stringify([c.cruces, c.partidos]), antes);
  });

  test('datos antiguos: tres ganadores no pierden al tercero', () => {
    const f = FORMATOS.unico;
    const cruces = [0, 1, 2].map(i => ({ id: `v${i}`, ronda: 0, posicion: i, localId: `j${i * 2 + 1}`, visitanteId: `j${i * 2 + 2}` }));
    let c = { cruces, partidos: motor.generarPartidosEliminacion(cruces, 0, 'unico') };
    c = jugar(motor.reconstruirCuadro(c.cruces, c.partidos, f), f, azar(5));
    comprobar(c, 6);
  });

  test('datos antiguos sin cruces posteriores guardados siguen siendo coherentes', () => {
    const f = FORMATOS.unico;
    const c = torneoDe8(f);
    const soloPrimera = c.cruces.filter(x => x.ronda === 0);
    assert.equal(motor.cuadroIncoherente(soloPrimera, c.partidos, c.campeon, f), false);
    assert.equal(motor.cuadroIncoherente(soloPrimera, c.partidos, c.partidos[0].localId === c.campeon ? 'otro' : c.partidos[0].localId, f), true);
  });

  // ── Posiciones ──
  test('ida y vuelta: decide el global entre los empatados', () => {
    const ps = [partido('A', 'B', 3, 3), partido('A', 'C', 3, 0), partido('B', 'A', 3, 0),
      partido('B', 'C', 1, 0), partido('C', 'A', 0, 3), partido('C', 'B', 3, 2)];
    for (const ids of [['A', 'B', 'C'], ['B', 'A', 'C'], ['C', 'A', 'B']]) {
      const t = motor.calcularPosiciones(ps, ids);
      const a = t.find(x => x.id === 'A');
      const b = t.find(x => x.id === 'B');
      assert.deepEqual([a.pts, a.dg, a.gf], [b.pts, b.dg, b.gf]);
      assert.deepEqual(t.map(x => x.id), ['B', 'A', 'C']);
    }
  });

  test('100.000 grupos de ida y vuelta: nadie queda bajo quien superó en el desempate', () => {
    const rnd = azar(11);
    const ids = ['A', 'B', 'C'];
    const comp = (x, y) => (y.pts - x.pts) || (y.dg - x.dg) || (y.gf - x.gf);
    for (let k = 0; k < 100000; k++) {
      const ps = [];
      for (const a of ids) for (const b of ids) if (a !== b) ps.push(partido(a, b, rnd(4), rnd(4)));
      const t = motor.calcularPosiciones(ps, ids);
      for (let i = 0; i < 2; i++) {
        if (comp(t[i], t[i + 1]) !== 0) continue;
        if (comp(t[0], t[2]) === 0) continue; // triple empate: la minitabla es la propia tabla
        const par = [t[i].id, t[i + 1].id];
        let dif = 0;
        ps.forEach(p => {
          if (p.localId === par[0] && p.visitanteId === par[1]) dif += p.golesLocal - p.golesVisitante;
          if (p.localId === par[1] && p.visitanteId === par[0]) dif -= p.golesLocal - p.golesVisitante;
        });
        assert.ok(dif >= 0);
      }
    }
  });

  // ── Reparto ──
  test('el reparto difiere como máximo en un jugador y respeta cabezas', () => {
    for (let n = 4; n <= 32; n++) for (let g = 1; g <= Math.floor(n / 2); g++) {
      const cabezas = g > 1 ? { 0: 'j1', [g - 1]: 'j2' } : { 0: 'j1' };
      const r = motor.repartirEnGrupos(J(n), g, cabezas);
      const t = r.map(x => x.length);
      assert.ok(Math.max(...t) - Math.min(...t) <= 1 && Math.min(...t) >= 2);
      assert.deepEqual(r.flat().sort(), J(n).sort());
      assert.equal(r[0][0], 'j1');
    }
  });

  test('calendario: cada pareja se enfrenta una vez, o dos en ida y vuelta', () => {
    const grupos = [{ id: 'g', jugadoresIds: J(5) }];
    assert.equal(motor.generarCalendarioGrupos(grupos, 'unico').length, 10);
    assert.equal(motor.generarCalendarioGrupos(grupos, 'ida_vuelta').length, 20);
  });
}
