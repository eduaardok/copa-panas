// Carga los scripts clásicos de la app (sin módulos) y devuelve sus funciones.
import { readFileSync } from 'node:fs';

export const leer = ruta => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

export function cargarScripts(rutas, nombres) {
  const codigo = rutas.map(leer).join('\n');
  return new Function(`${codigo}\nreturn { ${nombres.join(', ')} };`)();
}
