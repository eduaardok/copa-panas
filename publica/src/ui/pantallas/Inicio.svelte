<script lang="ts">
  import type { Registro } from '../../datos/almacen';
  import { avance, FASES, jugarDeNuevo } from '../../datos/torneo';
  import { agregarTorneo, archivar, borrarTorneo, confirmar, datos, descargar, exportar, importar, preguntar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import Icono from '../piezas/Icono.svelte';
  import Escudo from '../piezas/Escudo.svelte';
  import ElegirPlantilla from './ElegirPlantilla.svelte';
  let verArchivados = $state(false);
  const orden = $derived([...datos.registros].sort((a, b) => b.torneo.actualizado - a.torneo.actualizado));
  const activos = $derived(orden.filter(r => !r.archivado));
  const archivados = $derived(orden.filter(r => r.archivado));
  // El último que se tocó va primero y en grande: casi siempre es el que se busca
  const ultimo = $derived(activos[0]);
  function resumen({ torneo: t }: Registro) {
    if (t.campeon) return `Campeón: ${t.jugadores.find(j => j.id === t.campeon)?.nombre}`;
    const a = avance(t);
    return `${t.jugadores.length === 1 ? '1 jugador' : `${t.jugadores.length} jugadores`}${a.total ? `, ${a.jugados} de ${a.total} partidos` : ''}`;
  }
  const SEGUIR = { preparacion: 'Seguir preparando', finalizado: 'Ver al campeón' } as Partial<Record<string, string>>;

  async function mas(r: Registro) {
    const { torneo: t } = r;
    const v = await preguntar({
      titulo: t.nombre || 'Torneo', mensaje: '¿Qué quieres hacer?', cancelar: 'Cerrar',
      opciones: [{ valor: 'repetir', texto: 'Jugar de nuevo' }, { valor: 'exportar', texto: 'Exportar archivo' }, { valor: 'archivar', texto: r.archivado ? 'Sacar del archivo' : 'Archivar' }, { valor: 'borrar', texto: 'Borrar', clase: 'peligro', icono: 'basura' }]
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
      opciones: [{ valor: 'exportar', texto: 'Exportar y borrar' }, { valor: 'borrar', texto: 'Borrar', clase: 'peligro', icono: 'basura' }]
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
  <ul class="lista">
    {#each rs as r (r.torneo.id)}
      {const t = $derived(r.torneo)}
      <li class="torneo">
        <a href="#/torneo/{t.id}">
          <Escudo estilo={t.estilo} nombre={t.nombre} />
          <span class="textos"><h2 class="entera">{t.nombre || 'Sin nombre'}</h2>
          <span class="suave chico">{FASES[t.fase]}{r.nube ? ', compartido' : ''}. {resumen(r)}</span></span>
        </a>
        <button class="boton icono simple" type="button" aria-label="Opciones de {t.nombre}" onclick={() => mas(r)}><Icono nombre="puntos" /></button>
      </li>
    {/each}
  </ul>
{/snippet}
<div class="pila-l">
  {#if datos.danados.length}
    <section class="nota mal pila-s">
      <h3>Hay torneos que no se pudieron abrir</h3>
      {#each datos.danados as d (d.id)}
        <div class="fila envuelve"><span class="crece">{d.motivo}</span>
          <button class="boton" type="button" onclick={() => descargar(d.crudo, `torneo_danado_${d.id.slice(0, 12)}.json`)}>Descargar datos</button>
          <button class="boton peligro" type="button" onclick={async () => { if (await confirmar('¿Borrar los datos?', 'No se puede deshacer. Descárgalos antes si quieres intentar recuperarlos.', 'Borrar')) borrarTorneo(d.id); }}><Icono nombre="basura" tam={20} />Borrar</button></div>
      {/each}
    </section>
  {/if}
  {#if ultimo}
    {const t = $derived(ultimo.torneo)}
    <h1 class="oculto-visual">Mis torneos</h1>
    <section class={['bloque destacado', { 'al-borde': !datos.danados.length }]} aria-label="Último torneo">
      <div class="fila"><Escudo estilo={t.estilo} nombre={t.nombre} tam={64} /><p class="crece"><strong>{FASES[t.fase]}</strong>{#if ultimo.nube}<br />Compartido{/if}</p>
        <button class="boton icono simple" type="button" aria-label="Opciones de {t.nombre}" onclick={() => mas(ultimo)}><Icono nombre="puntos" /></button></div>
      <h2 class="entera">{t.nombre || 'Sin nombre'}</h2>
      <p>{resumen(ultimo)}</p>
      <a class="boton sobre-marca" href="#/torneo/{t.id}">{SEGUIR[t.fase] ?? 'Seguir jugando'}</a>
    </section>
    {#if activos.length > 1}<section class="pila-s"><h2>Otros torneos</h2>{@render lista(activos.slice(1))}</section>{/if}
    <div class="fila envuelve"><a class="boton primario" href="#/nuevo"><Icono nombre="mas" tam={18} />Nuevo torneo</a>{@render traerArchivo()}</div>
  {:else}
    <div class="bloque al-borde portada"><h1>Arma tu torneo</h1><p>Elige cómo empezar. Todo se puede cambiar después: nombre, equipos, colores y reglas.</p></div>
    <ElegirPlantilla />
    {@render traerArchivo()}
  {/if}
  {#if archivados.length}
    <div class="pila"><button class="boton simple al-inicio" type="button" aria-expanded={verArchivados} onclick={() => { verArchivados = !verArchivados; }}><Icono nombre="archivo" />Archivados ({archivados.length})</button>
    {#if verArchivados}{@render lista(archivados)}{/if}</div>
  {/if}
</div>
{#snippet traerArchivo()}<label class="boton importar al-inicio"><Icono nombre="entrar" />Importar un archivo<input class="oculto-visual" type="file" accept=".json,application/json" onchange={traer} /></label>{/snippet}
<style>
.lista { border-top: 1px solid var(--linea); } .torneo { display: flex; align-items: center; border-bottom: 1px solid var(--linea); }
  .torneo a { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--e4); padding: 14px 0; text-decoration: none; }
  .textos { flex: 1; min-width: 0; display: grid; gap: var(--e1); }
  .destacado { display: grid; gap: var(--e3); } .destacado h2 { font-size: clamp(2.75rem, 13vw, 4.5rem); line-height: .92; } .destacado :global(svg) { --contorno: var(--tinta); } .destacado .boton { color: var(--tinta); } .destacado .sobre-marca { color: #fff; margin-top: var(--e2); }
  .portada h1 { font-size: clamp(3.25rem, 17vw, 6rem); line-height: .88; max-width: 8ch; } .portada p { margin-top: var(--e4); max-width: 46ch; font-weight: 500; }
  .importar:focus-within { outline: 3px solid var(--foco); outline-offset: 3px; }
  @media (hover: hover) and (pointer: fine) { .torneo a:hover h2 { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 5px; } }
  @media (min-width: 1024px) {
    .destacado .sobre-marca { justify-self: start; min-width: 280px; } .lista { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); column-gap: var(--e7); }
  }
</style>
