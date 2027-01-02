<script lang="ts">
  import type { Snippet } from 'svelte';
  import { quitarAviso } from '../estado.svelte';
  import Icono from './Icono.svelte';
  let { titulo, detalle = '', cerrar, children }: { titulo: string; detalle?: string; cerrar: () => void; children: Snippet } = $props();
  const idTitulo = $props.id();
  let hoja: HTMLElement;

  // El foco entra al abrir, no sale con Tab y vuelve a donde estaba al cerrar
  $effect(() => {
    quitarAviso(); // un aviso previo taparía los botones
    const previo = document.activeElement as HTMLElement | null;
    const fondo = document.documentElement.style;
    fondo.overflow = 'hidden';
    (hoja.querySelector<HTMLElement>('[data-foco]') ?? hoja).focus({ preventScroll: true });
    return () => {
      fondo.overflow = '';
      if (previo?.isConnected) previo.focus({ preventScroll: true });
    };
  });
  function teclado(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); cerrar(); }
    if (e.key !== 'Tab') return;
    const focos = [...hoja.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href]')].filter(x => !x.hasAttribute('disabled') && x.offsetParent !== null);
    const [primero, ultimo] = [focos[0], focos[focos.length - 1]];
    if (e.shiftKey && (document.activeElement === primero || document.activeElement === hoja)) { e.preventDefault(); ultimo?.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero?.focus(); }
  }
</script>
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="telon" onclick={e => { if (e.target === e.currentTarget) cerrar(); }}>
  <div class="hoja" bind:this={hoja} role="dialog" aria-modal="true" aria-labelledby={idTitulo} tabindex="-1" onkeydown={teclado}>
    <div class="fila cabeza">
      <div class="crece"><h2 id={idTitulo} class="entera">{titulo}</h2>{#if detalle}<p class="chico suave">{detalle}</p>{/if}</div>
      <button class="boton icono simple" type="button" aria-label="Cerrar" onclick={cerrar}><Icono nombre="cerrar" tam={20} /></button>
    </div>
    {@render children()}
  </div>
</div>
<style>
.cabeza { margin-bottom: var(--e4); align-items: flex-start; } .cabeza .crece { padding-top: 10px; display: grid; gap: var(--e1); }
</style>
