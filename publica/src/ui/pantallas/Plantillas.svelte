<script lang="ts">
  import { esIncluida } from '../../datos/plantillas';
  import { confirmar, datos, estaCambiada, guardarPlantilla, quitarPlantilla } from '../estado.svelte';
  import { nuevoId } from '../../motor';
  import Escudo from '../piezas/Escudo.svelte';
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
<div class="pila-l">
  <div class="entrada-de-pantalla"><h1>Plantillas</h1><p class="suave">Cámbiales el nombre, los equipos, los colores o las reglas. Los torneos ya creados no cambian.</p></div>
  <ul class="lista">
    {#each datos.plantillas as p (p.id)}
      <li><Escudo estilo={p.estilo} nombre={p.nombre} /><h2 class="entera">{p.nombre}</h2>
        <div class="acciones"><a class="boton" href="#/plantilla/{p.id}">Editar</a><button class="boton" type="button" onclick={() => duplicar(p)}>Duplicar</button>
          {#if estaCambiada(p.id)}<button class={['boton', { peligro: !esIncluida(p.id) }]} type="button" onclick={() => quitar(p)}>{#if !esIncluida(p.id)}<Icono nombre="basura" tam={20} />{/if}{esIncluida(p.id) ? 'Restaurar' : 'Borrar'}</button>{/if}</div></li>
    {/each}
  </ul>
</div>
<style>
.lista { border-top: 1px solid var(--linea); } li { display: grid; grid-template-columns: auto minmax(0,1fr); align-items: center; gap: var(--e3) var(--e4); padding: var(--e4) 0; border-bottom: 1px solid var(--linea); } h2 { font-size: var(--t-grande); }
  .acciones { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: var(--e2); } .acciones .boton { flex: 1 1 auto; }
  @media (min-width: 640px) { li { grid-template-columns: auto minmax(0,1fr) auto; } .acciones { grid-column: auto; } .acciones .boton { flex: none; } }
</style>
