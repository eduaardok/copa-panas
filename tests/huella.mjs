// Actualiza la huella de sw.js: node tests/huella.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const raiz = r => new URL(`../${r}`, import.meta.url);
export const rutasShell = sw => [...sw.split('SHELL_LOCAL = [')[1].split('];')[0].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);

export function calcularHuella(sw) {
  const hash = createHash('sha256');
  for (const r of rutasShell(sw)) {
    const datos = readFileSync(raiz(r));
    hash.update(r).update(/\.(js|css|html|json)$/.test(r) ? datos.toString('utf8').replaceAll('\r\n', '\n') : datos);
  }
  return hash.digest('hex').slice(0, 8);
}

if (process.argv[1]?.endsWith('huella.mjs')) {
  const sw = readFileSync(raiz('sw.js'), 'utf8');
  const huella = calcularHuella(sw);
  writeFileSync(raiz('sw.js'), sw.replace(/HUELLA = '[^']*'/, `HUELLA = '${huella}'`));
  console.log(huella);
}
