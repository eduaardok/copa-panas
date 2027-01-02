<script lang="ts" module>
  // Formas macizas propias sobre una cuadrícula de 24, con la inclinación del logo.
  // `f` se rellena; `t` es trazo grueso para signos y flechas.
  const FORMAS: Record<string, { f?: string; t?: string; g?: number }> = {
    copa: { f: 'M6 3h12v2h4v3c0 3.2-2.2 5.2-5.2 5.4A6 6 0 0 1 14 15.2V18h3v3H7v-3h3v-2.8a6 6 0 0 1-2.8-1.8C4.2 13.2 2 11.2 2 8V5h4V3Zm0 5H5c0 1.1.5 1.9 1.4 2.3A8 8 0 0 1 6 8Zm12 0a8 8 0 0 1-.4 2.3C18.5 9.9 19 9.1 19 8h-1Z' },
    cancha: { f: 'M2 4h9v5.2a3 3 0 0 0 0 5.6V20H2v-5h3V9H2V4Zm11 0h9v5h-3v6h3v5h-9v-5.2a3 3 0 0 0 0-5.6V4Z' },
    llave: { f: 'M2 4h9v6.5h11v3.2H11V20H2v-3.2h5.8V7.2H2V4Z' },
    plantilla: { f: 'M2 3h20v5H2V3Zm0 7h7v11H2V10Zm9 0h11v11H11V10Z' },
    ajustes: { f: 'M2 5.5h9V3h4v2.5h7v3h-7V11h-4V8.5H2v-3Zm0 10h3V13h4v2.5h13v3H9V21H5v-2.5H2v-3Z' },
    archivo: { f: 'M2 3h20v5H2V3Zm1 7h18v11H3V10Zm5 3v3h8v-3H8Z' },
    basura: { f: 'M9 2h6v2h6v3H3V4h6V2ZM4 9h16l-1.5 13h-13L4 9Zm5 3v7h2v-7H9Zm4 0v7h2v-7h-2Z' },
    compartir: { f: 'M12 1l6.5 7H14v7h-4V8H5.5L12 1ZM2 12h4v6h12v-6h4v10H2V12Z' },
    entrar: { f: 'M10 1h4v7h4.5L12 15 5.5 8H10V1ZM2 12h4v6h12v-6h4v10H2V12Z' },
    sorteo: { f: 'M17 2.5l6 4.5-6 4.5v-9Zm0 10l6 4.5-6 4.5v-9Z', t: 'M2 7h4.5l8 10H18M2 17h4.5l2.2-2.8M12.3 9.8 14.5 7H18', g: 3.4 },
    mas: { t: 'M12 3v18M3 12h18', g: 4.4 }, menos: { t: 'M3 12h18', g: 4.4 },
    cerrar: { t: 'M5 5l14 14M19 5L5 19', g: 4 },
    atras: { t: 'M16 4l-8 8 8 8', g: 4.2 }, adelante: { t: 'M8 4l8 8-8 8', g: 4.2 }, arriba: { t: 'M4 16l8-8 8 8', g: 4.2 }, abajo: { t: 'M4 8l8 8 8-8', g: 4.2 },
    bien: { t: 'M3.5 12.5l6 6L21 6', g: 4.4 },
    puntos: { f: 'M2 9.8h4.4v4.4H2Zm7.8 0h4.4v4.4H9.8Zm7.8 0H22v4.4h-4.4Z' }
  };
  export type NombreIcono = 'copa' | 'cancha' | 'llave' | 'plantilla' | 'ajustes' | 'archivo' | 'basura' | 'compartir' | 'entrar' | 'sorteo' | 'mas' | 'menos' | 'cerrar' | 'atras' | 'adelante' | 'arriba' | 'abajo' | 'bien' | 'puntos';
  // Los signos quedan rectos: inclinados se leen como otra cosa
  const RECTOS = new Set<NombreIcono>(['mas', 'menos', 'cerrar', 'arriba', 'abajo', 'puntos']);
</script>
<script lang="ts">
  let { nombre, tam = 22 }: { nombre: NombreIcono; tam?: number } = $props();
  const forma = $derived(FORMAS[nombre]!);
</script>
<svg class="ico" width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true"><g transform={RECTOS.has(nombre) ? undefined : 'translate(2.1 0) skewX(-10)'}>
  {#if forma.f}<path d={forma.f} fill="currentColor" fill-rule="evenodd" />{/if}
  {#if forma.t}<path d={forma.t} fill="none" stroke="currentColor" stroke-width={forma.g} />{/if}</g></svg>
<style>.ico { flex: none; overflow: visible; }</style>
