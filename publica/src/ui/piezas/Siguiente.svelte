<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import type { Partido } from '../../motor';
  let { t, partido: p, detalle, abrir }: { t: Torneo; partido: Partido; detalle: string; abrir?: (() => void) | undefined } = $props();
  const lados = $derived([p.localId, p.visitanteId].map(id => t.jugadores.find(j => j.id === id)));
  // La letra se ajusta a la palabra más larga de los dos para no partir nombres
  const largo = $derived(Math.max(4, ...lados.flatMap(j => (j?.nombre ?? '').split(/\s+/).map(x => x.length))));
</script>
<section class="bloque" aria-label="Sigue ahora" style="--n:{largo}">
  <p class="titular arriba"><span>Sigue ahora</span><span>{detalle}</span></p>
  {#each lados as j, i (i)}
    {#if i}<span class="oculto-visual">contra</span>{/if}
    <p class="lado"><strong class="marcador entera">{j?.nombre}</strong>{#if j?.equipo}<span class="equipo">{j.equipo}</span>{/if}</p>
  {/each}
  {#if abrir}<button class="boton sobre-marca ancho" type="button" onclick={abrir}>Anotar resultado</button>{/if}
</section>
<style>
section { --ancho: 100vw; } .arriba { font-weight: 600; margin-bottom: var(--e3); }
  .lado { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 var(--e3); padding: 2px 0; }
  strong { font-size: clamp(2rem, calc((var(--ancho) - 40px) / (var(--n) * .44)), 4.25rem); line-height: .96; letter-spacing: -.03em; min-width: 0; } .equipo { font-weight: 500; margin-left: auto; }
  .boton { margin-top: var(--e4); }
  @media (min-width: 1024px) { section { --ancho: 480px; } }
</style>
