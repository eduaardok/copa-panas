import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

/** Escribe sw.js con la lista de archivos y una huella: si cambia algo, cambia la versión. */
function sinConexion(): Plugin {
  return {
    name: 'copa-panas-sin-conexion',
    apply: 'build',
    closeBundle() {
      const raiz = join(import.meta.dirname, 'dist');
      const archivos = readdirSync(raiz, { recursive: true, withFileTypes: true })
        .filter(f => f.isFile() && !['sw.js', '_headers'].includes(f.name))
        // Los alfabetos poco usados aquí se piden solo si hacen falta
        .filter(f => !/^inter-(vietnamese|greek|cyrillic|extra)/.test(f.name))
        .map(f => relative(raiz, join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();
      const huella = createHash('sha256');
      for (const a of archivos) huella.update(a).update(readFileSync(join(raiz, a)));
      const lista = archivos.map(a => (a === 'index.html' ? '/' : `/${a}`));
      const fuente = readFileSync(join(import.meta.dirname, 'src/sw.js'), 'utf8');
      writeFileSync(join(raiz, 'sw.js'), fuente.replace('__HUELLA__', huella.digest('hex').slice(0, 10)).replace("['__ARCHIVOS__']", JSON.stringify(lista)));
    }
  };
}

export default defineConfig({
  plugins: [svelte(), sinConexion()],
  build: { target: ['es2021', 'safari15', 'chrome100', 'firefox100'], assetsInlineLimit: 0 },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  test: { include: ['pruebas/**/*.test.ts'], environment: 'node' }
});
