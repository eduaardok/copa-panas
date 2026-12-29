<script lang="ts">
  import { esIncluida } from '../../datos/plantillas';
  import { confirmar, datos, estaCambiada, guardarPlantilla, quitarPlantilla } from '../estado.svelte';
  import { nuevoId } from '../../motor';
  import Distintivo from '../piezas/Distintivo.svelte';
  import Icono from '../piezas/Icono.svelte';
  import { ir } from '../ruta.svelte';
  import type { Plantilla } from '../../datos/esquema';
  function duplicar(p: Plantilla) {
    const id = nuevoId();
    if (guardarPlantilla({ ...p, id, nombre: `${p.nombre} (copia)`.slice(0, 60) })) ir(`/plantilla/${id}`);
  }
  async function quitar(p: Plantilla) {
    const incluida = esIncluida(p.id);
    if (await confirmar(incluida ? '¿Restaurar la plantilla?' : '¿Borrar la plantilla?', `${incluida ? 'Vuelve a su versión original.' : 'No se puede deshacer.'} Tus torneos no cambian.`, incluida ? 'Restaurar' : 'Borrar')) quitarPlantilla(p.id);
  }
</script>
<div class="pila">
  <div><h1 class="marcador">Plantillas</h1><p class="suave" style="margin-top:8px">Cámbiales el nombre, los equipos, los colores o las reglas. Los torneos ya creados no cambian.</p></div>
  <ul class="rejilla">
    {#each datos.plantillas as p (p.id)}
      <li class="tarjeta pila"><div class="fila"><Distintivo estilo={p.estilo} formato={p.config.formato} /><h2 class="marcador entera nombre">{p.nombre}</h2></div>
        <div class="fila" style="flex-wrap:wrap; gap:8px"><a class="boton crece" href="#/plantilla/{p.id}">Editar</a><button class="boton crece" type="button" onclick={() => duplicar(p)}>Duplicar</button>
          {#if estaCambiada(p.id)}<button class={['boton crece', { peligro: !esIncluida(p.id) }]} type="button" onclick={() => quitar(p)}>{#if !esIncluida(p.id)}<Icono nombre="basura" tam={20} />{/if}{esIncluida(p.id) ? 'Restaurar' : 'Borrar'}</button>{/if}</div></li>
    {/each}
  </ul>
</div>
<style>.nombre { font-size: var(--t-nombre); }</style>
