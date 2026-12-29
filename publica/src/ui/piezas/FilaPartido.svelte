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
  <span class={['lado', { der, pierde: estado < 0 }]}><span class="nombre">{#if estado > 0}<span class="visto"><Icono nombre="bien" tam={18} trazo={3} /></span>{/if}<span class="textos entera">{j?.nombre}{#if estado > 0}<span class="oculto-visual"> ganó</span>{/if}{#if j?.equipo}<span class="equipo">{j.equipo}</span>{/if}</span></span></span>
{/snippet}
{#snippet contenido()}
  {@render lado(p.localId, gana, false)}
  {#if p.jugado}<span class="marcador goles"><span class={{ menos: gana < 0 }}>{p.golesLocal}</span><span class="oculto-visual"> a </span><span class="menos" aria-hidden="true">:</span><span class={{ menos: gana > 0 }}>{p.golesVisitante}</span></span>
  {:else if abrir}<span class="anotar">Anotar<span class="oculto-visual"> resultado</span></span>
  {:else}<span class="suave">contra</span>{/if}
  {@render lado(p.visitanteId, -gana, true)}
{/snippet}
{#if abrir}
  <button type="button" class="partido" onclick={abrir}>{@render contenido()}{#if p.jugado}<span class="oculto-visual">Corregir resultado</span>{/if}</button>
{:else}<div class="partido">{@render contenido()}</div>{/if}
<style>
  .partido { width: 100%; min-height: 64px; padding: 10px 12px; display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: 10px; background: var(--tarjeta); border: 0; border-radius: 14px; text-align: left; }
  button.partido { cursor: pointer; transition: transform 140ms var(--salida); } button.partido:active { transform: scale(.985); }
  .lado { min-width: 0; line-height: 1.3; } .der { text-align: right; }
  .nombre { display: flex; align-items: flex-start; gap: 4px; font-weight: 600; } .der .nombre { flex-direction: row-reverse; } .textos { min-width: 0; hyphens: auto; }
  .visto { color: var(--verde); padding-top: 1px; } .pierde .nombre { font-weight: 400; color: var(--texto-2); }
  .equipo { display: block; font-weight: 400; font-size: var(--t-chico); color: var(--texto-2); }
  .goles { display: flex; justify-content: center; gap: 8px; min-width: 76px; padding: 7px 10px 5px; border-radius: 8px; font-size: var(--t-nombre); background: var(--placa); color: var(--placa-texto); } .menos { color: var(--placa-2); }
  .anotar { min-height: 40px; padding: 0 14px; display: grid; place-items: center; border: 2px solid var(--primario-texto); border-radius: 10px; color: var(--primario-texto); font-weight: 600; }
  @media (max-width: 359.9px) { .partido { padding: 10px 8px; gap: 6px; } .goles { min-width: 64px; padding-inline: 6px; } .anotar { padding: 0 8px; } }
  @media (hover: hover) and (pointer: fine) { button.partido:hover { background: var(--elevado); } }
  @media (prefers-reduced-motion: reduce) { button.partido { transition: none; } button.partido:active { transform: none; } }
</style>
