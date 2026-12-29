import test from 'node:test';
import assert from 'node:assert/strict';
import { leer } from './cargar.mjs';
import { calcularHuella } from './huella.mjs';

test('la huella de sw.js corresponde al contenido publicado', () => {
  const sw = leer('sw.js');
  assert.equal(sw.match(/HUELLA = '([^']*)'/)[1], calcularHuella(sw), 'Ejecuta: node tests/huella.mjs');
});

test('todo script de index.html queda disponible sin conexión', () => {
  const sw = leer('sw.js');
  for (const [, ruta] of leer('index.html').matchAll(/<script src="(\.\/[^"]+)"/g)) assert.ok(sw.includes(`'${ruta}'`), ruta);
});
