import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Las dos versiones comparten identidad (spec 016, FR-003): si un valor cambia en una, cambia en la otra.
const leer = ruta => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const bloque = (css, selector) => css.slice(css.indexOf(`${selector} {`)).match(/\{([^}]*)\}/)[1];
const valores = texto => Object.fromEntries([...texto.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]));

const COMPARTIDOS = ['--marca', '--marca-viva', '--tinta', '--tinta-2', '--fondo', '--alto', '--mas-alto', '--texto', '--texto-2', '--linea', '--linea-control',
  '--marca-texto', '--puesto-fondo', '--puesto-texto', '--verde', '--rojo', '--rojo-tenue', '--inclina', '--radio', '--corte', '--toque', '--entra', '--momento', '--salida', '--cajon'];

test('la app actual y la versión pública usan los mismos valores de diseño', () => {
  const actual = leer('../styles.css');
  const publica = leer('../publica/src/ui/estilos.css');
  for (const [a, b] of [[':root', ':root'], ['[data-theme="light"]', "[data-tema='claro']"]]) {
    const x = valores(bloque(actual, a));
    const y = valores(bloque(publica, b));
    for (const clave of COMPARTIDOS) assert.equal(x[clave], y[clave], `${clave} en ${a}`);
  }
});

test('la app actual no bloquea el zoom', () => {
  assert.doesNotMatch(leer('../index.html'), /user-scalable=no|maximum-scale/);
});
