<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { global, legsDe, type Cruce, type PartidoEliminacion } from '../../motor';
  import Icono from './Icono.svelte';
  let { t, cruce: c, abrir }: { t: Torneo; cruce: Cruce; abrir?: ((id: string) => void) | undefined } = $props();
  const de = (id: string | null) => t.jugadores.find(j => j.id === id);
  const legs = $derived(legsDe(t.partidosEliminacion, c.id));
  const ultimo = $derived(legs[legs.length - 1]);
  const ganador = $derived(c.visitanteId ? ultimo?.ganadorId ?? null : c.localId);
  const g = $derived(global(legs));
  // En la vuelta se invierte la localía: los goles se muestran siempre en la fila de cada jugador
  const goles = (p: PartidoEliminacion, id: string | null) => (p.localId === id ? p.golesLocal : p.golesVisitante);
  const vuelta = (p: PartidoEliminacion) => (legs.length > 1 ? (p.leg === 2 ? ', vuelta' : ', ida') : '');
</script>
<div class={['cruce', { doble: legs.length > 1 }]}>
  <div class="cuerpo">
    <div class="nombres">
      {#each [c.localId, c.visitanteId] as id, i (i)}
        {const j = $derived(de(id))}
        <div class={['fila-j', { pierde: ganador !== null && ganador !== id }]}>
          {#if id}{#if ganador === id && c.visitanteId}<span class="visto"><Icono nombre="bien" tam={16} /><span class="oculto-visual">Avanza</span></span>{/if}
            <span class="textos"><span class="nombre entera">{j?.nombre}</span>{#if j?.equipo}<span class="entera chico suave">{j.equipo}</span>{/if}</span>
          {:else}<span class="suave">Pase directo</span>{/if}
        </div>
      {/each}
    </div>
    {#each legs as p (p.id)}
      {#snippet dentro()}
        {#if legs.length > 1}<span class="leg" aria-hidden="true">{p.leg === 1 ? 'Ida' : 'Vuelta'}</span>{/if}
        {#if p.jugado}
          {#each [c.localId, c.visitanteId] as id (id)}<span class={['marcador gol', { menos: goles(p, id)! < goles(p, id === c.localId ? c.visitanteId : c.localId)! || (legs.length === 1 && ganador !== id) }]}>{goles(p, id)}</span>{/each}
        {:else}<span class="anotar">{abrir ? 'Anotar' : 'Por jugar'}</span>{/if}
      {/snippet}
      {#if abrir}<button type="button" class={['partido goles', { falta: !p.jugado }]} onclick={() => abrir(p.id)}><span class="oculto-visual">{p.jugado ? 'Corregir resultado' : 'Anotar resultado'}{vuelta(p)}: {de(p.localId)?.nombre} contra {de(p.visitanteId)?.nombre}</span>{@render dentro()}</button>
      {:else}<div class={['partido goles', { falta: !p.jugado }]}>{@render dentro()}</div>{/if}
    {/each}
  </div>
  {#if legs.length > 1 && legs.some(l => l.jugado)}<p class="pie chico suave">Global: {de(c.localId)?.nombre} {g.a}, {de(c.visitanteId)?.nombre} {g.b}</p>{/if}
  {#if ultimo?.desempateGanadorId}<p class="pie chico suave">Avanza {de(ultimo.desempateGanadorId)?.nombre}{ultimo.desempateTipo === 'penales' ? ' por penales' : ''}</p>{/if}
</div>
<style>
.cruce { position: relative; background: var(--alto); } .cuerpo { display: flex; min-height: 124px; }
  .nombres { flex: 1; min-width: 0; display: grid; grid-auto-rows: 1fr; } .doble .nombres { padding-top: 1.625rem; }
  .fila-j { display: flex; align-items: center; gap: var(--e2); padding: 6px 14px; min-width: 0; line-height: 1.3; } .fila-j + .fila-j { border-top: 2px solid var(--fondo); }
  .textos { min-width: 0; } .textos > span { display: block; } .nombre { font-weight: 700; } .pierde .nombre { font-weight: 400; color: var(--texto-2); } .visto { color: var(--verde); }
  .goles { flex: none; width: 4rem; padding: 0; display: flex; flex-direction: column; border: 0; border-left: 2px solid var(--fondo); background: none; color: var(--marca-texto); }
  .gol { flex: 1; display: grid; place-items: center; font-size: 2.25rem; } .gol + .gol { border-top: 2px solid var(--fondo); } .menos { color: var(--texto-2); }
  .leg { height: 1.625rem; display: grid; place-items: center; font-size: var(--t-chico); color: var(--texto-2); }
  .falta { width: 6rem; background: var(--marca); color: var(--tinta); } .falta .leg { color: inherit; } .doble .falta { width: 4.75rem; } div.falta { background: var(--mas-alto); color: var(--texto-2); }
  .anotar { flex: 1; display: grid; place-items: center; font-weight: 800; font-style: italic; } .pie { padding: var(--e2) 14px; border-top: 2px solid var(--fondo); overflow-wrap: anywhere; }
  button.goles { cursor: pointer; } button.goles:focus-visible { --foco: currentColor; outline-offset: -5px; }
  /* Con un solo partido, todo el cruce responde al toque */
  .cruce:not(.doble) button.goles::after { content: ''; position: absolute; inset: 0; }
  @media (hover: hover) and (pointer: fine) { .cruce:not(.doble):has(button):hover { background: var(--mas-alto); } button.falta:hover, .cruce:not(.doble):hover button.falta { background: var(--marca-viva); } .doble button.goles:hover { text-decoration: underline; } }
</style>
