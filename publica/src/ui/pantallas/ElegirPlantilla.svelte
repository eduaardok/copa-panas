<script lang="ts">
  import type { Plantilla } from '../../datos/esquema';
  import { crearTorneo } from '../../datos/torneo';
  import { agregarTorneo, datos } from '../estado.svelte';
  import Distintivo from '../piezas/Distintivo.svelte';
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
      <Distintivo estilo={p.estilo} formato={p.config.formato} />
      <span class="textos"><span class="marcador">{p.nombre}</span><span class="suave chico">{FORMATO[p.config.formato]}{p.conEquipos ? `, ${p.equipos.length} equipos` : ''}</span></span>
    </button></li>
  {/each}
</ul>
<style>
  button { width: 100%; border: 0; min-height: 88px; display: flex; align-items: center; gap: 16px; text-align: left; cursor: pointer; transition: transform 140ms var(--salida); } button:active { transform: scale(.985); }
  .textos { display: grid; gap: 4px; min-width: 0; } .marcador { font-size: var(--t-nombre); overflow-wrap: anywhere; }
  @media (hover: hover) and (pointer: fine) { button:hover { background: var(--elevado); } }
</style>
