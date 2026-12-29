import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { expect, test } from 'vitest';
import * as motor from '../src/motor';
// @ts-expect-error casos compartidos con v1, en JavaScript
import { definirCasosMotor } from '../../tests/casos-motor.mjs';

// Los mismos casos que v1 (FR-001 de la spec 009)
definirCasosMotor({ ...motor, generarCalendarioGrupos: motor.generarCalendario }, test, assert);

const J = (n: number) => Array.from({ length: n }, (_, i) => `j${i + 1}`);
const p = (localId: string, visitanteId: string, golesLocal: number, golesVisitante: number) =>
  ({ id: `${localId}${visitanteId}`, localId, visitanteId, golesLocal, golesVisitante, jugado: true });

test('calendario: nadie juega dos veces en una jornada y todos se enfrentan', () => {
  for (let n = 2; n <= 32; n++) for (const formato of ['unico', 'ida_vuelta'] as const) {
    const ps = motor.generarCalendario([{ id: 'g', jugadoresIds: J(n) }], formato);
    expect(ps).toHaveLength((n * (n - 1)) / (formato === 'unico' ? 2 : 1));
    const porJornada = new Set<string>();
    for (const x of ps) for (const id of [x.localId, x.visitanteId]) {
      const k = `${x.jornada}/${id}`;
      expect(porJornada.has(k)).toBe(false);
      porJornada.add(k);
    }
    expect(new Set(ps.map(x => `${x.localId}-${x.visitanteId}`)).size).toBe(ps.length);
  }
});

test('puntaje configurable', () => {
  const t = motor.calcularPosiciones([p('A', 'B', 1, 0), p('A', 'C', 2, 0), p('B', 'C', 1, 1)], ['A', 'B', 'C'],
    { puntos: { victoria: 2, empate: 1, derrota: 0 }, desempates: ['dg'] });
  expect(t.map(x => [x.id, x.pts])).toEqual([['A', 4], ['B', 1], ['C', 1]]);
});

test('el orden de los desempates cambia la tabla', () => {
  // A y B con 3 puntos: A le ganó a B, pero B tiene mejor diferencia
  const ps = [p('A', 'B', 1, 0), p('C', 'A', 1, 0), p('B', 'C', 5, 0)];
  const con = (d: motor.Criterio[]) => motor.calcularPosiciones(ps, ['A', 'B', 'C'], { ...motor.REGLAS_TABLA_BASE, desempates: d })[0]!.id;
  expect(con(['dg', 'directo'])).toBe('B');
  const dos = [p('A', 'B', 1, 0), p('C', 'A', 1, 0), p('B', 'C', 5, 0), p('D', 'C', 1, 0), p('A', 'D', 0, 0), p('B', 'D', 0, 0)];
  const orden = (d: motor.Criterio[]) => motor.calcularPosiciones(dos, ['A', 'B', 'C', 'D'], { ...motor.REGLAS_TABLA_BASE, desempates: d }).map(x => x.id);
  expect(orden(['directo']).indexOf('A')).toBeLessThan(orden(['directo']).indexOf('B'));
  expect(orden(['dg']).indexOf('B')).toBeLessThan(orden(['dg']).indexOf('A'));
});

test('lideres detecta un empate total en el primer lugar', () => {
  expect(motor.lideres([p('A', 'B', 1, 1)], ['A', 'B'], motor.REGLAS_TABLA_BASE)).toEqual(['A', 'B']);
  expect(motor.lideres([p('A', 'B', 0, 1)], ['A', 'B'], motor.REGLAS_TABLA_BASE)).toEqual(['B']);
});

test('intercambiar lugares nunca pierde a nadie ni deja un cruce vacío', () => {
  for (let n = 2; n <= 17; n++) {
    let c: motor.Emparejamiento[] = motor.proponerCruces(J(n));
    for (let k = 0; k < 200; k++) {
      const azar = (): [number, 'localId' | 'visitanteId'] => [Math.floor(Math.random() * c.length), Math.random() < 0.5 ? 'localId' : 'visitanteId'];
      c = motor.intercambiarLugares(c, azar(), azar());
      expect(motor.validarCruces(c, J(n)).valido).toBe(true);
    }
  }
});

test('la clasificación general compara por partido entre grupos de distinto tamaño', () => {
  const grupos = [{ id: 'x', nombre: 'A', jugadoresIds: ['A', 'B', 'C'] }, { id: 'y', nombre: 'B', jugadoresIds: ['D', 'E'] }];
  const ps = [p('A', 'B', 1, 0), p('A', 'C', 0, 0), p('B', 'C', 0, 0)].map(x => ({ ...x, grupoId: 'x', jornada: 1 }))
    .concat([{ ...p('D', 'E', 1, 0), grupoId: 'y', jornada: 1 }]);
  expect(motor.clasificacionGeneral(grupos, ps, motor.REGLAS_TABLA_BASE)[0]!.id).toBe('D');
});

test('el motor no importa otras capas ni nombra competiciones (Principio II)', () => {
  const dir = new URL('../src/motor/', import.meta.url);
  for (const f of readdirSync(dir)) {
    const codigo = readFileSync(new URL(f, dir), 'utf8');
    expect(codigo).not.toMatch(/from '\.\.|svelte|localStorage|fetch\(|mundial|champions|selecciones|clubes/i);
  }
});
