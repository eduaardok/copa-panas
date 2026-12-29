import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarScripts, leer } from './cargar.mjs';
import { definirCasosMotor } from './casos-motor.mjs';

const motor = cargarScripts(['motor.js'], [
  'generarCalendarioGrupos', 'calcularPosiciones', 'generarPartidosEliminacion', 'proponerCruces',
  'validarCruces', 'reconstruirCuadro', 'cuadroIncoherente', 'repartirEnGrupos'
]);
definirCasosMotor(motor, test, assert);

test('el motor no menciona competiciones (Principio II)', () => {
  assert.doesNotMatch(leer('motor.js').split("'use strict'")[1], /mundial|champions|fc ?26|COMPETICIONES/i);
});
