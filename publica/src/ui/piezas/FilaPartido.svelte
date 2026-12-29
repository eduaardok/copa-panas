<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import type { Partido, PartidoEliminacion } from '../../motor';
  let { t, partido, abrir, nota = '' }: { t: Torneo; partido: Partido; abrir?: (() => void) | undefined; nota?: string } = $props();
  const de = (id: string) => t.jugadores.find(j => j.id === id);
  const local = $derived(de(partido.localId));
  const visita = $derived(de(partido.visitanteId));
  const e = $derived(partido as Partial<PartidoEliminacion>);
</script>
{#snippet contenido()}
  {#if nota}<span class="nota-p">{nota}</span>{/if}
  <span class="lado"><span class={['corta nombre', { gana: e.ganadorId === partido.localId }]}>{local?.nombre}</span>{#if local?.equipo}<span class="corta equipo">{local.equipo}</span>{/if}</span>
  <span class={['marcador', { falta: !partido.jugado }]}>{#if partido.jugado}{partido.golesLocal}<span class="oculto-visual"> a </span><span aria-hidden="true">-</span>{partido.golesVisitante}{:else}vs{/if}</span>
  <span class="lado der"><span class={['corta nombre', { gana: e.ganadorId === partido.visitanteId }]}>{visita?.nombre}</span>{#if visita?.equipo}<span class="corta equipo">{visita.equipo}</span>{/if}</span>
  {#if e.desempateGanadorId}<span class="nota-p">Avanza {de(e.desempateGanadorId)?.nombre}{e.desempateTipo === 'penales' ? ' por penales' : ''}</span>{/if}
{/snippet}
{#if abrir}
  <button type="button" class="partido" onclick={abrir}>{@render contenido()}<span class="oculto-visual">{partido.jugado ? 'Corregir resultado' : 'Anotar resultado'}</span></button>
{:else}<div class="partido">{@render contenido()}</div>{/if}
<style>
  .partido { width: 100%; min-height: 60px; padding: 10px 14px; display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: 4px 12px; background: var(--tarjeta); border: 1px solid var(--borde); border-radius: 14px; text-align: left; }
  button.partido { cursor: pointer; transition: transform 140ms var(--salida); } button.partido:active { transform: scale(.985); }
  .lado, .nombre, .equipo { display: block; min-width: 0; } .der { text-align: right; } .nombre { font-weight: 700; font-size: 15px; }
  .equipo { font-size: 13px; color: var(--texto-2); } .gana { color: var(--acento-texto); }
  .marcador { font-size: 28px; min-width: 60px; text-align: center; color: var(--acento-texto); } .marcador.falta { font-size: 18px; color: var(--texto-2); }
  .nota-p { grid-column: 1 / -1; font-size: 13px; color: var(--texto-2); }
  @media (hover: hover) and (pointer: fine) { button.partido:hover { border-color: var(--acento-texto); } }
</style>
