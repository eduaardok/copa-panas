<script lang="ts">
  import type { Registro } from '../../datos/almacen';
  import { avance, FASES, jugarDeNuevo } from '../../datos/torneo';
  import { agregarTorneo, archivar, borrarTorneo, confirmar, datos, descargar, exportar, importar, preguntar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import Icono from '../piezas/Icono.svelte';
  import ElegirPlantilla from './ElegirPlantilla.svelte';
  let verArchivados = $state(false);
  const orden = $derived([...datos.registros].sort((a, b) => b.torneo.actualizado - a.torneo.actualizado));
  const activos = $derived(orden.filter(r => !r.archivado));
  const archivados = $derived(orden.filter(r => r.archivado));

  async function mas(r: Registro) {
    const { torneo: t } = r;
    const v = await preguntar({
      titulo: t.nombre || 'Torneo', mensaje: '¿Qué quieres hacer?', cancelar: 'Cerrar',
      opciones: [{ valor: 'repetir', texto: 'Jugar de nuevo' }, { valor: 'exportar', texto: 'Exportar archivo' }, { valor: 'archivar', texto: r.archivado ? 'Sacar del archivo' : 'Archivar' }, { valor: 'borrar', texto: 'Borrar', clase: 'peligro' }]
    });
    if (v === 'repetir') { const n = jugarDeNuevo(t); if (agregarTorneo(n)) ir(`/torneo/${n.id}`); }
    if (v === 'exportar') exportar(t);
    if (v === 'archivar') archivar(t.id, !r.archivado);
    if (v === 'borrar') void borrar(r);
  }
  async function borrar(r: Registro) {
    const v = await preguntar({
      titulo: '¿Borrar el torneo?',
      mensaje: `Se borrará "${r.torneo.nombre}" de este dispositivo. No se puede deshacer.${r.nube ? ' La copia compartida sigue en la nube; para quitarla, primero deja de compartir.' : ''}`,
      opciones: [{ valor: 'exportar', texto: 'Exportar y borrar' }, { valor: 'borrar', texto: 'Borrar', clase: 'peligro' }]
    });
    if (v === 'exportar') exportar(r.torneo);
    if (v) borrarTorneo(r.torneo.id);
  }
  async function traer(e: Event & { currentTarget: HTMLInputElement }) {
    const entrada = e.currentTarget;
    const f = entrada.files?.[0];
    const id = f ? await importar(f) : null;
    entrada.value = '';
    if (id) ir(`/torneo/${id}`);
  }
</script>
{#snippet lista(rs: Registro[])}
  <ul class="rejilla tres">
    {#each rs as r (r.torneo.id)}
      {const a = $derived(avance(r.torneo))}
      {const t = $derived(r.torneo)}
      <li class="tarjeta torneo">
        <a href="#/torneo/{t.id}">
          <span class="fila"><span class={['etiqueta', { viva: !['preparacion', 'finalizado'].includes(t.fase), oro: t.fase === 'finalizado' }]}>{FASES[t.fase]}</span>{#if r.nube}<span class="suave chico">Compartido</span>{/if}</span>
          <h2 class="corta">{t.nombre || 'Sin nombre'}</h2>
          <span class="suave chico">{t.campeon ? `Campeón: ${t.jugadores.find(j => j.id === t.campeon)?.nombre}` : `${t.jugadores.length} jugadores${a.total ? `, ${a.jugados} de ${a.total} partidos` : ''}`}</span>
        </a>
        <button class="boton icono simple" type="button" aria-label="Opciones de {t.nombre}" onclick={() => mas(r)}><Icono nombre="ajustes" /></button>
      </li>
    {/each}
  </ul>
{/snippet}
<div class="pila" style="gap:24px">
  {#if datos.danados.length}
    <section class="nota mal pila-s">
      <h3>Hay torneos que no se pudieron abrir</h3>
      {#each datos.danados as d (d.id)}
        <div class="fila" style="flex-wrap:wrap"><span class="crece">{d.motivo}</span>
          <button class="boton" type="button" onclick={() => descargar(d.crudo, `torneo_danado_${d.id.slice(0, 12)}.json`)}>Descargar datos</button>
          <button class="boton peligro" type="button" onclick={async () => { if (await confirmar('¿Borrar los datos?', 'No se puede deshacer. Descárgalos antes si quieres intentar recuperarlos.', 'Borrar')) borrarTorneo(d.id); }}>Borrar</button></div>
      {/each}
    </section>
  {/if}
  {#if activos.length}
    <div class="fila"><h1 class="crece">Mis torneos</h1><a class="boton primario" href="#/nuevo"><Icono nombre="mas" />Nuevo</a></div>
    {@render lista(activos)}
  {:else}
    <div><h1>Arma tu torneo</h1><p class="suave" style="margin-top:8px">Elige cómo empezar. Todo se puede cambiar después: nombre, equipos, colores y reglas.</p></div>
    <ElegirPlantilla />
  {/if}
  {#if archivados.length}
    <button class="boton simple" style="justify-self:start" type="button" aria-expanded={verArchivados} onclick={() => { verArchivados = !verArchivados; }}><Icono nombre="archivo" />Archivados ({archivados.length})</button>
    {#if verArchivados}{@render lista(archivados)}{/if}
  {/if}
  <label class="boton simple importar">Importar un torneo desde un archivo<input class="oculto-visual" type="file" accept=".json,application/json" onchange={traer} /></label>
</div>
<style>
  .torneo { display: flex; align-items: center; padding: 0 8px 0 0; } .torneo a { flex: 1; min-width: 0; display: grid; gap: 6px; padding: 16px; color: inherit; text-decoration: none; }
  .torneo h2 { font-size: 28px; } .importar { justify-self: start; text-align: left; } .importar:focus-within { outline: 3px solid var(--acento-texto); }
</style>
