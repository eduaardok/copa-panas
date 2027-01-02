<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { clasificarian, tablaDe } from '../../datos/torneo';
  let { t, grupoId }: { t: Torneo; grupoId: string } = $props();
  const filas = $derived(tablaDe(t, grupoId));
  const jugador = $derived(new Map(t.jugadores.map(j => [j.id, j])));
  // Sin partidos jugados el orden no dice nada: no se marca a nadie
  const pasan = $derived(new Set(t.config.formato === 'grupos_eliminacion' && t.partidosGrupos.some(p => p.jugado) ? clasificarian(t) : []));
  const abierta = $derived(t.fase === 'grupos');
</script>
<div class="pila-s">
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
        <tr class={{ corte: i > 0 && pasan.has(filas[i - 1]!.id) && !pasan.has(s.id) }}>
          <td><span class={['marcador puesto', { pasa: pasan.has(s.id) }]}>{i + 1}</span></td>
          <th scope="row" class="izq"><span class="entera">{j?.nombre}</span>{#if pasan.has(s.id)}<span class="oculto-visual">{abierta ? ', pasaría hoy' : ', clasificado'}</span>{/if}{#if j?.equipo}<span class="entera equipo">{j.equipo}</span>{/if}</th>
          <td>{s.pj}</td><td class="amplio">{s.pg}</td><td class="amplio">{s.pe}</td><td class="amplio">{s.pp}</td><td class="amplio">{s.gf}</td><td class="amplio">{s.gc}</td>
          <td>{s.dg > 0 ? '+' : ''}{s.dg}</td><td class="marcador pts">{s.pts}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#if pasan.size}<p class="chico suave clave" aria-hidden="true"><span class="marcador puesto pasa">1</span>{abierta ? 'Pasarían con los resultados de hoy' : 'Clasificados a la llave'}</p>{/if}
</div>
<style>
table { width: 100%; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums; }
  th, td { padding: 6px 2px; text-align: center; font-weight: 400; width: min(2.6em, 14vw); }
  th:first-child, td:first-child { width: min(3.25rem, 60px); padding-left: 0; text-align: left; } th.izq { width: auto; text-align: left; }
  thead th { font-size: var(--t-chico); color: var(--texto-2); } abbr { text-decoration: none; }
  tbody tr { border-top: 1px solid var(--linea); height: 58px; } tbody tr:last-child { border-bottom: 1px solid var(--linea); } tbody tr.corte { border-top: 4px solid var(--marca-texto); } tbody th { font-weight: 600; line-height: 1.3; } tbody th .entera { display: block; }
  .equipo { font-size: var(--t-chico); font-weight: 400; color: var(--texto-2); }
  /* El puesto es el dorsal */
  .puesto { position: relative; isolation: isolate; width: 2.375rem; max-width: 48px; height: 2.625rem; display: grid; place-items: center; font-size: 2.375rem; letter-spacing: -.04em; color: var(--texto-2); }
  .pasa { color: var(--puesto-texto); } .pasa::before { content: ''; position: absolute; z-index: -1; inset: 0; background: var(--puesto-fondo); transform: skewX(var(--inclina)); }
  td.pts { font-size: var(--t-grande); font-weight: 900; } td:last-child, th:last-child { text-align: right; padding-right: 0; }
  .clave { display: flex; align-items: center; gap: var(--e2); } .clave .puesto { width: 1.375rem; height: 1.5rem; flex: none; font-size: 1.375rem; }
  .amplio { display: none; }
  @media (min-width: 640px) { .amplio { display: table-cell; } }
</style>
