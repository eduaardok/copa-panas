<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { avance, definirClasificados, elegirCampeonLiga, empatadosEnLiga, gruposCompletos } from '../../datos/torneo';
  import { confirmar, modificar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import DialogoPartido from '../piezas/DialogoPartido.svelte';
  import FilaPartido from '../piezas/FilaPartido.svelte';
  import Tabla from '../piezas/Tabla.svelte';
  let { t, soloLectura = false }: { t: Torneo; soloLectura?: boolean } = $props();
  let indice = $state(0);
  let abierto = $state<string | null>(null);
  const g = $derived(t.grupos[indice] ?? t.grupos[0]!);
  const partidos = $derived(t.partidosGrupos.filter(p => p.grupoId === g.id));
  const jornadas = $derived([...new Set(partidos.map(p => p.jornada))].sort((a, b) => a - b));
  const empatados = $derived(t.campeon ? [] : empatadosEnLiga(t));
  const faltan = $derived(t.partidosGrupos.filter(p => !p.jugado).length);
  async function armar() {
    if (!gruposCompletos(t) && !(await confirmar('Faltan partidos', `Quedan ${faltan} sin jugar. Los clasificados saldrán de la tabla actual.`, 'Armar la llave igual'))) return;
    if (modificar(t.id, x => (x.fase === 'grupos' ? definirClasificados(x) : x))) ir(`/torneo/${t.id}/llave`);
  }
</script>
{#if !soloLectura && empatados.length}
  <section class="nota pila-s" style="margin-bottom:24px"><h3>Hay empate total en el primer lugar. ¿Quién es el campeón?</h3>
    <div class="fichas">{#each empatados as id (id)}<button class="boton" type="button" onclick={() => modificar(t.id, x => elegirCampeonLiga(x, id))}>{t.jugadores.find(j => j.id === id)?.nombre}</button>{/each}</div></section>
{/if}
{#if t.grupos.length > 1}
  <div class="opciones" role="group" aria-label="Grupo" style="margin-bottom:16px">
    {#each t.grupos as x, i (x.id)}<label><input type="radio" name="grupo" checked={x.id === g.id} onchange={() => { indice = i; }} /><span>{x.nombre}</span></label>{/each}
  </div>
{/if}
<div class="lados">
  <section class="pila fijo">
    <h2>{t.config.formato === 'liga' ? 'Posiciones' : g.nombre}</h2>
    <Tabla {t} grupoId={g.id} />
    {#if !soloLectura && t.config.formato === 'grupos_eliminacion' && t.fase === 'grupos'}
      <button class={['boton ancho', { primario: faltan === 0 }]} type="button" onclick={armar}>Armar la llave</button>
      {#if faltan}<p class="suave chico">{avance(t).jugados} de {t.partidosGrupos.length} partidos de grupos jugados.</p>{/if}
    {/if}
  </section>
  <section class="pila">
    {#each jornadas as n (n)}
      <div class="pila-s"><h3 class="suave">Fecha {n}</h3>
        {#each partidos.filter(p => p.jornada === n) as p (p.id)}<FilaPartido {t} partido={p} abrir={soloLectura ? undefined : () => { abierto = p.id; }} />{/each}</div>
    {/each}
  </section>
</div>
{#if abierto}{#key abierto}<DialogoPartido {t} partidoId={abierto} cerrar={() => { abierto = null; }} />{/key}{/if}
<style>
  .lados { display: grid; gap: 32px; } .lados > * { min-width: 0; align-content: start; }
  @media (min-width: 1024px) { .lados { grid-template-columns: minmax(0,1.15fr) minmax(0,1fr); gap: 40px; align-items: start; } .fijo { position: sticky; top: 96px; } }
</style>
