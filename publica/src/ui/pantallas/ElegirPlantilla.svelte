<script lang="ts">
  import type { Plantilla } from '../../datos/esquema';
  import { crearTorneo } from '../../datos/torneo';
  import { agregarTorneo, datos } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  const FORMATO = { liga: 'Liga, todos contra todos', eliminacion: 'Eliminación directa', grupos_eliminacion: 'Grupos y eliminación' };
  function usar(p: Plantilla) {
    const t = crearTorneo(p);
    if (agregarTorneo(t)) ir(`/torneo/${t.id}`);
  }
</script>
<ul class="rejilla">
  {#each datos.plantillas as p (p.id)}
    <li><button type="button" class="tarjeta" onclick={() => usar(p)}>
      {#if p.estilo.logo}<img src={p.estilo.logo} alt="" width="48" height="48" />{:else}<span class="colores" aria-hidden="true">{#each [p.estilo.secundario, p.estilo.primario, p.estilo.acento] as c}<i style:background={c}></i>{/each}</span>{/if}
      <span class="textos"><span class="marcador">{p.nombre}</span><span class="suave chico">{FORMATO[p.config.formato]}{p.conEquipos ? `, ${p.equipos.length} equipos` : ''}</span></span>
    </button></li>
  {/each}
</ul>
<style>
  button { width: 100%; min-height: 88px; display: flex; align-items: center; gap: 16px; text-align: left; cursor: pointer; transition: transform 140ms var(--salida); } button:active { transform: scale(.985); }
  .colores { display: flex; width: 48px; height: 48px; flex: none; border-radius: 12px; overflow: hidden; border: 1px solid var(--borde); } i { flex: 1; } img { object-fit: contain; }
  .textos { display: grid; gap: 4px; min-width: 0; } .marcador { font-size: 26px; overflow-wrap: anywhere; }
  @media (hover: hover) and (pointer: fine) { button:hover { border-color: var(--acento-texto); } }
</style>
