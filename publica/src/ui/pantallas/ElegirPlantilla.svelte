<script lang="ts">
  import type { Plantilla } from '../../datos/esquema';
  import { crearTorneo } from '../../datos/torneo';
  import { agregarTorneo, datos } from '../estado.svelte';
  import Escudo from '../piezas/Escudo.svelte';
  import Icono from '../piezas/Icono.svelte';
  import { ir } from '../ruta.svelte';
  const FORMATO = { liga: 'Liga, todos contra todos', eliminacion: 'Eliminación directa', grupos_eliminacion: 'Grupos y eliminación' };
  function usar(p: Plantilla) {
    const t = crearTorneo(p);
    if (agregarTorneo(t)) ir(`/torneo/${t.id}`);
  }
</script>
<ul class="lista">
  {#each datos.plantillas as p (p.id)}
    <li><button type="button" onclick={() => usar(p)}>
      <Escudo estilo={p.estilo} nombre={p.nombre} />
      <span class="textos"><span class="marcador">{p.nombre}</span><span class="suave chico">{FORMATO[p.config.formato]}{p.conEquipos ? `, ${p.equipos.length} equipos` : ''}</span></span>
      <span class="ir"><Icono nombre="adelante" /></span>
    </button></li>
  {/each}
</ul>
<style>
.lista { border-top: 1px solid var(--linea); } li { border-bottom: 1px solid var(--linea); }
  button { width: 100%; min-height: 92px; padding: var(--e3) 0; border: 0; background: none; display: flex; align-items: center; gap: var(--e4); text-align: left; cursor: pointer; }
  .textos { flex: 1; display: grid; gap: var(--e1); min-width: 0; } .marcador { font-size: var(--t-grande); overflow-wrap: anywhere; }
  .ir { color: var(--marca-texto); transition: transform var(--toque) var(--salida); } button:active .ir { transform: translateX(6px); }
  @media (hover: hover) and (pointer: fine) { button:hover .ir { transform: translateX(6px); } button:hover .marcador { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 5px; } }
  @media (min-width: 1024px) { .lista { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); column-gap: var(--e7); } }
  @media (prefers-reduced-motion: reduce) { .ir { transition: none; } button:active .ir, button:hover .ir { transform: none; } }
</style>
