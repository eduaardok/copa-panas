<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import type { Partido } from '../../motor';
  let { t, partido: p, detalle, abrir }: { t: Torneo; partido: Partido; detalle: string; abrir?: (() => void) | undefined } = $props();
  const de = (id: string) => t.jugadores.find(j => j.id === id);
</script>
<section class="placa pila" aria-label="Sigue ahora">
  <p class="titular chico"><span>Sigue ahora</span><span>{detalle}</span></p>
  <div class="lados">
    {#each [p.localId, p.visitanteId] as id, i (id)}
      {const j = $derived(de(id))}
      {#if i}<span class="marcador contra"><span aria-hidden="true">VS</span><span class="oculto-visual">contra</span></span>{/if}
      <p class={{ der: i }}><strong class="entera">{j?.nombre}</strong>{#if j?.equipo}<span class="entera chico">{j.equipo}</span>{/if}</p>
    {/each}
  </div>
  {#if abrir}<button class="boton claro ancho" type="button" onclick={abrir}>Anotar resultado</button>{/if}
</section>
<style>
  .lados { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); gap: 12px; align-items: center; }
  .lados p { line-height: 1.3; } .der { text-align: right; } strong, p > .entera { display: block; } strong { font-size: 1.125rem; font-weight: 600; }
  .contra { font-size: var(--t-nombre); } .chico, .contra { color: var(--placa-2); }
</style>
