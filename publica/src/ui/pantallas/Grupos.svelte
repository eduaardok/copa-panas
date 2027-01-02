<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { definirClasificados, elegirCampeonLiga, empatadosEnLiga } from '../../datos/torneo';
  import type { PartidoGrupo } from '../../motor';
  import { confirmar, modificar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import DialogoPartido from '../piezas/DialogoPartido.svelte';
  import FilaPartido from '../piezas/FilaPartido.svelte';
  import Icono from '../piezas/Icono.svelte';
  import Siguiente from '../piezas/Siguiente.svelte';
  import Tabla from '../piezas/Tabla.svelte';
  let { t, soloLectura = false }: { t: Torneo; soloLectura?: boolean } = $props();
  const A_LA_VISTA = 3;
  const pendientesDe = (grupoId: string) => t.partidosGrupos.filter(p => p.grupoId === grupoId && !p.jugado).sort((a, b) => a.jornada - b.jornada);
  // Se entra por el primer grupo con partidos por jugar
  // svelte-ignore state_referenced_locally
  let indice = $state(Math.max(0, t.grupos.findIndex(g => pendientesDe(g.id).length)));
  let abierto = $state<string | null>(null);
  let verTodos = $state(false);
  const g = $derived(t.grupos[indice] ?? t.grupos[0]!);
  const faltanAqui = $derived(pendientesDe(g.id));
  const resto = $derived(faltanAqui.slice(1));
  const jugados = $derived(t.partidosGrupos.filter(p => p.grupoId === g.id && p.jugado).sort((a, b) => b.jornada - a.jornada));
  const empatados = $derived(t.campeon ? [] : empatadosEnLiga(t));
  const faltan = $derived(t.partidosGrupos.filter(p => !p.jugado).length);
  const porArmar = $derived(!soloLectura && t.config.formato === 'grupos_eliminacion' && t.fase === 'grupos');
  const otro = $derived(faltanAqui.length ? -1 : t.grupos.findIndex(x => pendientesDe(x.id).length));
  const abrir = (p: PartidoGrupo) => (soloLectura ? undefined : () => { abierto = p.id; });
  const elegir = (i: number) => { indice = i; verTodos = false; };
  async function armar() {
    if (faltan && !(await confirmar('Faltan partidos', `Quedan ${faltan} sin jugar. Los clasificados saldrán de la tabla actual.`, 'Armar la llave igual'))) return;
    if (modificar(t.id, x => (x.fase === 'grupos' ? definirClasificados(x) : x))) ir(`/torneo/${t.id}/llave`);
  }
</script>
{#snippet fechas(ps: PartidoGrupo[])}
  {#each [...new Set(ps.map(p => p.jornada))] as n (n)}
    <div><h3 class="chico suave">Fecha {n}</h3><div class="filas">{#each ps.filter(p => p.jornada === n) as p (p.id)}<FilaPartido {t} partido={p} abrir={abrir(p)} />{/each}</div></div>
  {/each}
{/snippet}
{#if !soloLectura && empatados.length}
  <section class="nota pila-s empate"><h2>Hay empate total en el primer lugar. ¿Quién es el campeón?</h2>
    <div class="fichas">{#each empatados as id (id)}<button class="boton" type="button" onclick={() => modificar(t.id, x => elegirCampeonLiga(x, id))}>{t.jugadores.find(j => j.id === id)?.nombre}</button>{/each}</div></section>
{/if}
{#if t.grupos.length > 1}
  <div class="pestanas elegir" role="group" aria-label="Grupo">
    {#each t.grupos as x, i (x.id)}<label><input type="radio" name="grupo" checked={x.id === g.id} onchange={() => elegir(i)} /><span>{x.nombre}</span></label>{/each}
  </div>
{/if}
<div class="zonas">
  {#if faltanAqui[0] || porArmar}
    <section class="pila sigue">
      {#if faltanAqui[0]}<Siguiente {t} partido={faltanAqui[0]} detalle="Fecha {faltanAqui[0].jornada}" abrir={abrir(faltanAqui[0])} />
      {:else if porArmar && !faltan}<div class="bloque pila"><h2>Terminaron los grupos</h2><p>Revisa quiénes pasan y define los cruces.</p><button class="boton sobre-marca ancho" type="button" onclick={armar}>Armar la llave</button></div>
      {:else if otro >= 0}<div class="bloque pila"><h2>{g.nombre} terminó</h2><p>{faltan === 1 ? 'Falta 1 partido' : `Faltan ${faltan} partidos`} en otros grupos.</p><button class="boton sobre-marca ancho" type="button" onclick={() => elegir(otro)}>Ir al {t.grupos[otro]!.nombre}</button></div>{/if}
      {#if resto.length}
        <div class="titular"><h2>Después</h2><span class="chico suave">{resto.length === 1 ? 'Queda 1' : `Quedan ${resto.length}`}</span></div>
        {@render fechas(verTodos ? resto : resto.slice(0, A_LA_VISTA))}
        {#if resto.length > A_LA_VISTA}<button class="boton simple al-inicio" type="button" aria-expanded={verTodos} onclick={() => { verTodos = !verTodos; }}><Icono nombre={verTodos ? 'arriba' : 'abajo'} tam={18} />{verTodos ? 'Ver menos' : `Ver los ${resto.length} pendientes`}</button>{/if}
      {/if}
    </section>
  {/if}
  <section class="pila-s posiciones"><h2>Posiciones</h2><Tabla {t} grupoId={g.id} />
    {#if porArmar && faltan}<div class="pila-s antes"><p class="chico suave">Faltan {faltan} de {t.partidosGrupos.length} partidos de grupos. También puedes seguir sin jugarlos.</p><button class="boton" type="button" onclick={armar}>Armar la llave</button></div>{/if}
  </section>
  {#if jugados.length}
    <section class="pila jugados"><div class="titular"><h2>Jugados</h2><span class="chico suave">{jugados.length} de {jugados.length + faltanAqui.length}</span></div>{@render fechas(jugados)}</section>
  {/if}
</div>
{#if abierto}{#key abierto}<DialogoPartido {t} partidoId={abierto} cerrar={() => { abierto = null; }} />{/key}{/if}
<style>
.empate { margin-bottom: var(--e5); }
  .pestanas { display: flex; gap: var(--e1); overflow-x: auto; margin: calc(var(--e5) * -1) calc(var(--e4) * -1) 0; padding: 0 6px; scrollbar-width: none; } .pestanas::-webkit-scrollbar { display: none; }
  .pestanas label { flex: none; } .pestanas span { position: relative; min-height: 54px; padding: 0 var(--e3); display: grid; place-items: center; font-weight: 600; color: var(--texto-2); }
  .pestanas input:checked + span { color: var(--marca-texto); font-weight: 800; font-style: italic; font-size: 1.125rem; } .pestanas input:checked + span::after { content: ''; position: absolute; inset: auto 8px 4px; height: 5px; background: var(--marca); transform: skewX(-30deg); }
  .pestanas input:focus-visible + span { outline-offset: -4px; }
  .zonas { display: grid; gap: 40px; } .zonas > * { min-width: 0; } .sigue { gap: var(--e5); } h3 { margin-bottom: var(--e1); } .sigue > .titular { margin-bottom: -12px; } .antes { margin-top: var(--e3); }
  .posiciones:first-child { margin-top: var(--e5); }
  @media (min-width: 640px) { .pestanas { margin-inline: 0; margin-bottom: var(--e3); padding: 0; } }
  @media (min-width: 1024px) {
    .pestanas { margin-top: calc(var(--e6) * -1 + 8px); margin-bottom: var(--e4); } .zonas { grid-template-columns: minmax(0,1fr) minmax(0,1.15fr); grid-template-rows: auto 1fr; gap: 40px 56px; align-items: start; }
    .sigue, .jugados { grid-column: 1; } .posiciones { margin-top: 0 !important; grid-column: 2; grid-row: 1 / span 2; position: sticky; top: 104px; }
  }
</style>
