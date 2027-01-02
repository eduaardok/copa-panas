import test from 'node:test';
import assert from 'node:assert/strict';
import { leer } from './cargar.mjs';

const html = leer('index.html');
const app = leer('app.js');
const simbolos = new Map([...html.matchAll(/<symbol id="ico-([a-z]+)"[^>]*>(.*?)<\/symbol>/g)].map(m => [m[1], m[2]]));
const usados = new Set([
  ...[...(html + app).matchAll(/#ico-([a-z]+)/g)].map(m => m[1]),
  ...[...app.matchAll(/iconoHTML\('([a-z]+)'\)/g)].map(m => m[1])
]);

test('todo icono usado existe y no sobra ninguno', () => {
  assert.deepEqual([...usados].filter(n => !simbolos.has(n)), [], 'faltan en index.html');
  assert.deepEqual([...simbolos.keys()].filter(n => !usados.has(n)), [], 'sobran en index.html');
});

test('los iconos compartidos tienen el mismo dibujo que en la versión pública', () => {
  const publica = leer('publica/src/ui/piezas/Icono.svelte');
  const inclina = publica.match(/'(translate\([^']+)'/)[1];
  let iguales = 0;
  for (const [, nombre, cuerpo] of publica.matchAll(/(\w+): \{ ([^}]+) \}/g)) {
    const simbolo = simbolos.get(nombre);
    if (!simbolo) continue;
    for (const [, trazo] of cuerpo.matchAll(/[ft]: '([^']+)'/g)) assert.ok(simbolo.includes(`d="${trazo}"`), nombre);
    if (simbolo.includes('<g')) assert.ok(simbolo.includes(inclina), nombre);
    iguales++;
  }
  assert.ok(iguales > 5);
});

test('lo único que llega de otro servidor es la letra', () => {
  const pedidos = [...(html + leer('sw.js')).matchAll(/https:\/\/([\w.-]+)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(pedidos)].filter(d => !/^fonts\.(googleapis|gstatic)\.com$/.test(d)), []);
});
