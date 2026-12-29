<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { tablaDe } from '../../datos/torneo';
  let { t, grupoId }: { t: Torneo; grupoId: string } = $props();
  const filas = $derived(tablaDe(t, grupoId));
  const jugador = $derived(new Map(t.jugadores.map(j => [j.id, j])));
</script>
<div class="marco">
  <table>
    <caption class="oculto-visual">Posiciones</caption>
    <thead><tr><th scope="col"><span class="oculto-visual">Puesto</span></th><th scope="col" class="izq">Jugador</th>
      <th scope="col"><abbr title="Partidos jugados">PJ</abbr></th>
      <th scope="col" class="amplio"><abbr title="Ganados">G</abbr></th><th scope="col" class="amplio"><abbr title="Empatados">E</abbr></th><th scope="col" class="amplio"><abbr title="Perdidos">P</abbr></th>
      <th scope="col" class="amplio"><abbr title="Goles a favor">GF</abbr></th><th scope="col" class="amplio"><abbr title="Goles en contra">GC</abbr></th>
      <th scope="col"><abbr title="Diferencia de gol">DG</abbr></th><th scope="col">Pts</th></tr></thead>
    <tbody>
      {#each filas as s, i (s.id)}
        {const j = $derived(jugador.get(s.id))}
        <tr class={{ lider: i === 0 && s.pj > 0 }}>
          <td class="marcador puesto">{i + 1}</td>
          <th scope="row" class="izq"><span class="corta">{j?.nombre}</span>{#if j?.equipo}<span class="corta equipo">{j.equipo}</span>{/if}</th>
          <td>{s.pj}</td><td class="amplio">{s.pg}</td><td class="amplio">{s.pe}</td><td class="amplio">{s.pp}</td><td class="amplio">{s.gf}</td><td class="amplio">{s.gc}</td>
          <td>{s.dg > 0 ? '+' : ''}{s.dg}</td><td class="marcador pts">{s.pts}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
<style>
  .marco { background: var(--tarjeta); border: 1px solid var(--borde); border-radius: 16px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums; }
  th, td { padding: 10px 4px; text-align: center; font-weight: 500; width: 44px; }
  th:first-child, td:first-child { width: 40px; padding-left: 8px; } th.izq { width: auto; text-align: left; }
  thead th { font-size: 13px; font-weight: 700; color: var(--texto-2); } abbr { text-decoration: none; }
  tbody tr { border-top: 1px solid var(--borde); } tbody th { font-weight: 700; } tbody th span { display: block; }
  .equipo { font-size: 13px; font-weight: 500; color: var(--texto-2); } .puesto { font-size: 18px; color: var(--texto-2); }
  .pts { font-size: 24px; } td:last-child, th:last-child { padding-right: 10px; width: 52px; }
  .lider .puesto, .lider .pts { color: var(--acento-texto); }
  .amplio { display: none; }
  @media (min-width: 640px) { .amplio { display: table-cell; } }
</style>
