<script lang="ts">
  import type { Estilo } from '../../datos/esquema';
  import { textoSobre } from '../../datos/colores';
  let { estilo, nombre, tam = 56 }: { estilo: Estilo; nombre: string; tam?: number } = $props();
  const id = $props.id();
  const letra = $derived(([...nombre.trim()][0] ?? 'C').toUpperCase());
</script>
<!-- El escudo es el lugar de los colores de cada torneo -->
{#if estilo.logo}<img src={estilo.logo} alt="" width={tam} height={tam} />
{:else}
  <svg width={tam} height={tam} viewBox="0 0 48 48" aria-hidden="true">
    <defs><clipPath id="{id}-c"><path d="M5 3h38v23c0 10-8 15.5-19 20C13 41.5 5 36 5 26V3Z" /></clipPath></defs>
    <g clip-path="url(#{id}-c)"><path fill={estilo.primario} d="M0 0h48v48H0z" /><path fill={estilo.secundario} d="M39 0h6L36.5 48h-6z" /><path fill={estilo.acento} d="M46 0h6l-8.5 48h-6z" /></g>
    <path d="M5 3h38v23c0 10-8 15.5-19 20C13 41.5 5 36 5 26V3Z" fill="none" stroke="var(--contorno, var(--texto))" stroke-width="2.5" />
    <text x="19" y="31" text-anchor="middle" fill={textoSobre(estilo.primario)}>{letra}</text>
  </svg>{/if}
<style>
  img { object-fit: contain; flex: none; border-radius: var(--radio); } svg { flex: none; display: block; }
  text { font: italic 900 25px var(--titulo); font-stretch: 84%; }
</style>
