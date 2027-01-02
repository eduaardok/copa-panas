<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import type { Partido } from '../../motor';
  import Icono from './Icono.svelte';
  let { t, partido: p, abrir }: { t: Torneo; partido: Partido; abrir?: (() => void) | undefined } = $props();
  const de = (id: string) => t.jugadores.find(j => j.id === id);
  // 1 si gana el local, 2 si gana la visita, 0 si empatan o falta jugar
  const gana = $derived(p.jugado ? Math.sign((p.golesLocal ?? 0) - (p.golesVisitante ?? 0)) : 0);
</script>
{#snippet lado(id: string, estado: number, der: boolean)}
  {const j = $derived(de(id))}
  <span class={['lado', { der, pierde: estado < 0 }]}><span class="nombre">{#if estado > 0}<span class="visto"><Icono nombre="bien" tam={16} /></span>{/if}<span class="textos entera">{j?.nombre}{#if estado > 0}<span class="oculto-visual"> ganó</span>{/if}{#if j?.equipo}<span class="equipo">{j.equipo}</span>{/if}</span></span></span>
{/snippet}
{#snippet contenido()}
  {@render lado(p.localId, gana, false)}
  {#if p.jugado}<span class="marcador goles"><span class={{ gana: gana > 0 }}>{p.golesLocal}</span><span class="oculto-visual"> a </span><span class="guion" aria-hidden="true"></span><span class={{ gana: gana < 0 }}>{p.golesVisitante}</span></span>
  {:else if abrir}<span class="anotar">Anotar<span class="oculto-visual"> resultado</span></span>
  {:else}<span class="suave">contra</span>{/if}
  {@render lado(p.visitanteId, -gana, true)}
{/snippet}
{#if abrir}
  <button type="button" class="partido" onclick={abrir}>{@render contenido()}{#if p.jugado}<span class="oculto-visual">Corregir resultado</span>{/if}</button>
{:else}<div class="partido">{@render contenido()}</div>{/if}
<style>
.partido { width: 100%; min-height: 64px; padding: 10px 0; display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: var(--e3); background: none; border: 0; text-align: left; }
  :global(.filas) > button.partido + :global(button.partido) { border-top: 1px solid var(--linea); }
  button.partido { cursor: pointer; }
  .lado { min-width: 0; line-height: 1.3; } .der { text-align: right; }
  .nombre { display: flex; align-items: flex-start; gap: 6px; font-weight: 600; } .der .nombre { flex-direction: row-reverse; } .textos { min-width: 0; hyphens: auto; }
  .visto { color: var(--verde); padding-top: 2px; } .pierde .nombre { font-weight: 400; color: var(--texto-2); }
  .equipo { display: block; font-weight: 400; font-size: var(--t-chico); color: var(--texto-2); }
  .goles { display: grid; grid-template-columns: minmax(1ch,auto) 12px minmax(1ch,auto); align-items: center; justify-content: center; gap: 9px; min-width: 88px; font-size: 2.25rem; color: var(--texto-2); } .gana { color: var(--marca-texto); } .guion { height: 4px; background: var(--linea-control); transform: skewX(var(--inclina)); }
  .anotar { position: relative; isolation: isolate; min-height: 44px; min-width: 88px; padding: 0 var(--e4); display: grid; place-items: center; font-weight: 800; font-style: italic; color: var(--marca-texto); transition: transform var(--toque) var(--salida); } .anotar::before { content: ''; position: absolute; z-index: -1; inset: 0; border: 2px solid currentColor; border-radius: var(--radio); transform: skewX(var(--inclina)); }
  button.partido:active .anotar { transform: scale(.95); }
  @media (max-width: 359.9px) { .partido { gap: 8px; } .goles { min-width: 72px; font-size: var(--t-grande); gap: 6px; } .anotar { min-width: 72px; padding: 0 10px; } }
  @media (hover: hover) and (pointer: fine) { button.partido:hover .anotar { color: var(--tinta); } button.partido:hover .anotar::before { background: var(--marca); border-color: var(--marca-texto); } button.partido:hover .nombre { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; } }
  @media (prefers-reduced-motion: reduce) { .anotar { transition: none; } button.partido:active .anotar { transform: none; } }
</style>
