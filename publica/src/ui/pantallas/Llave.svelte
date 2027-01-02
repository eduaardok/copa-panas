<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { alternarClasificado, confirmarCruces, definirClasificados, general, nombreDeRonda, prepararCruces, volverAGrupos } from '../../datos/torneo';
  import { intercambiarLugares, mezclar, nombreRonda, tamanoCuadro, validarCruces } from '../../motor';
  import { avisar, confirmar, modificar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import DialogoPartido from '../piezas/DialogoPartido.svelte';
  import Cruce from '../piezas/Cruce.svelte';
  import Icono from '../piezas/Icono.svelte';
  let { t, soloLectura = false }: { t: Torneo; soloLectura?: boolean } = $props();
  let abierto = $state<string | null>(null);
  let elegida = $state<number | null>(null);
  const nombre = (id: string | null) => t.jugadores.find(j => j.id === id)?.nombre ?? 'Pase directo';
  const conGrupos = $derived(t.config.formato === 'grupos_eliminacion');
  const orden = $derived(conGrupos && t.fase === 'clasificados' ? general(t) : []);
  const pases = $derived(t.clasificados.length >= 2 ? tamanoCuadro(t.clasificados.length) - t.clasificados.length : 0);
  const rondas = $derived([...new Set(t.cruces.map(c => c.ronda))].sort((a, b) => a - b));
  const ronda = $derived(elegida !== null && rondas.includes(elegida) ? elegida : rondas[rondas.length - 1] ?? 0);

  // Rondas que aún no se forman: en escritorio se dibujan vacías hasta el campeón
  const primera = $derived(t.cruces.filter(c => c.ronda === 0).length);
  const futuras = $derived(primera ? Array.from({ length: Math.max(0, Math.log2(primera) + 1 - rondas.length) }, (_, i) => rondas.length + i) : []);
  const campeon = $derived(t.campeon ? nombre(t.campeon) : null);

  type Lado = 'localId' | 'visitanteId';
  const lugar = (i: number, lado: Lado) => `${i}:${lado}`;
  function mover(i: number, lado: Lado, e: Event & { currentTarget: HTMLSelectElement }) {
    const [oi, ol] = e.currentTarget.value.split(':') as [string, Lado];
    const nuevo = intercambiarLugares(t.borradorCruces, [i, lado], [Number(oi), ol]);
    if (nuevo === t.borradorCruces) avisar('Un cruce no puede quedar sin jugadores.', 'mal');
    else modificar(t.id, x => ({ ...x, borradorCruces: nuevo }));
    e.currentTarget.value = lugar(i, lado);
  }
  const lugares = $derived(t.borradorCruces.flatMap((c, i) => ([['localId', c.localId], ['visitanteId', c.visitanteId]] as const).map(([l, id]) => ({ clave: lugar(i, l), texto: id ? nombre(id) : `Pase directo (cruce ${i + 1})` }))));
  async function rehacer() {
    if (await confirmar('¿Rehacer la llave?', 'Se borran todos los resultados de eliminación.', 'Rehacer la llave')) modificar(t.id, definirClasificados);
  }
</script>
{#if t.fase === 'grupos'}
  <p class="nota">La llave se arma cuando terminan los grupos.</p>{#if !soloLectura}<a class="boton debajo" href="#/torneo/{t.id}/grupos">Ver los partidos</a>{/if}
{:else if t.fase === 'clasificados'}
  {#if soloLectura}<p class="nota">El organizador está armando la llave.</p>{:else}
  <div class="lados">
    {#if conGrupos}
      <section class="pila">
        <h2>Clasificados ({t.clasificados.length})</h2>
        <ul class="lista">
          {#each orden as s, i (s.id)}
            <li><label class="interruptor"><input type="checkbox" checked={t.clasificados.includes(s.id)} onchange={() => modificar(t.id, x => alternarClasificado(x, s.id))} />
              <span class="marcador lugar">{i + 1}</span><span class="crece entera">{nombre(s.id)}</span><span class="suave chico">{s.puesto + 1}.º {s.grupoNombre}, {s.pts} pts</span></label></li>
          {/each}
        </ul>
        <button class="boton al-inicio" type="button" onclick={() => { if (modificar(t.id, volverAGrupos)) ir(`/torneo/${t.id}`); }}><Icono nombre="atras" />Volver a grupos</button>
      </section>
    {/if}
    <section class="pila">
      <h2>{t.borradorCruces.length ? nombreRonda(0, t.borradorCruces.length) : 'Primera ronda'}</h2>
      {#if t.clasificados.length < 2}<p class="nota mal">Elige al menos 2 jugadores.</p>{:else}
        <p class="suave chico">{pases ? `${pases === 1 ? 'Hay 1 pase directo' : `Hay ${pases} pases directos`} a la siguiente ronda. ` : ''}Al cambiar un lugar, los dos jugadores se intercambian.</p>
        <ol class="rejilla uno">
          {#each t.borradorCruces as c, i (i)}
            <li class="cruce"><h3>Cruce {i + 1}</h3>
              {#each ['localId', 'visitanteId'] as const as lado, k}
                {#if k === 1 && c.visitanteId === null}<p class="pase">Pase directo</p>{:else}
                <select class="entrada" aria-label="Cruce {i + 1}, jugador {k + 1}" value={lugar(i, lado)} onchange={e => mover(i, lado, e)}>{#each lugares as l (l.clave)}<option value={l.clave}>{l.texto}</option>{/each}</select>{/if}
              {/each}</li>
          {/each}
        </ol>
        {#if !conGrupos}<button class="boton" type="button" onclick={() => modificar(t.id, x => prepararCruces(x, mezclar(x.clasificados)))}><Icono nombre="sorteo" />Sortear otra vez</button>{/if}
        <button class="boton primario" type="button" disabled={!validarCruces(t.borradorCruces, t.clasificados).valido} onclick={() => modificar(t.id, confirmarCruces)}>Confirmar la llave</button>
      {/if}
    </section>
  </div>{/if}
{:else}
  {#if rondas.length > 1}<div class="opciones elegir rondas" role="group" aria-label="Ronda">
    {#each rondas as r (r)}<label><input type="radio" name="ronda" checked={r === ronda} onchange={() => { elegida = r; }} /><span>{nombreDeRonda(t, r)}</span></label>{/each}
  </div>{/if}
  <div class="cuadro">
    {#each rondas as r (r)}
      <section class={['columna', { visible: r === ronda }]} aria-label={nombreDeRonda(t, r)}>
        <h2>{nombreDeRonda(t, r)}</h2>
        <div class="cruces">{#each t.cruces.filter(c => c.ronda === r) as c (c.id)}<div class={['celda', { union: t.cruces.filter(x => x.ronda === r).length > 1 }]}><Cruce {t} cruce={c} abrir={soloLectura ? undefined : id => { abierto = id; }} /></div>{/each}</div>
      </section>
    {/each}
    {#each futuras as r (r)}
      <section class="columna futura" aria-label={nombreDeRonda(t, r)}><h2>{nombreDeRonda(t, r)}</h2>
        <div class="cruces">{#each { length: primera / 2 ** r } as _}<div class={['celda', { union: primera / 2 ** r > 1 }]}><p class="hueco">Por definir</p></div>{/each}</div></section>
    {/each}
    <section class="columna futura remate" aria-label="Campeón"><h2>Campeón</h2>
      <div class="cruces"><div class="celda">{#if campeon}<p class="hueco oro"><Icono nombre="copa" tam={48} /><strong class="marcador entera">{campeon}</strong></p>{:else}<p class="hueco"><Icono nombre="copa" tam={40} />Se conoce al jugar la final</p>{/if}</div></div></section>
  </div>
  {#if !soloLectura}<button class="boton rehacer" type="button" onclick={rehacer}>Rehacer la llave</button>{/if}
{/if}
{#if abierto}{#key abierto}<DialogoPartido {t} partidoId={abierto} cerrar={() => { abierto = null; }} />{/key}{/if}
<style>
.debajo { margin-top: var(--e4); } .rehacer { margin-top: 40px; }
  .lados { display: grid; gap: 40px; } .lista li { border-bottom: 1px solid var(--linea); } .lista li:first-child { border-top: 1px solid var(--linea); } .lista label { min-height: 56px; font-weight: 600; } .lugar { width: 1.5em; font-size: var(--t-grande); color: var(--marca-texto); } .lista .chico { font-weight: 400; } .lista li:not(:has(:checked)) .lugar { color: var(--texto-2); }
  .cruce { display: grid; gap: var(--e2); align-content: start; } .pase { display: flex; align-items: center; min-height: 50px; padding: 8px 14px; color: var(--texto-2); border: 2px dashed var(--linea-control); border-radius: var(--radio); }
  .rondas { margin-bottom: var(--e5); } .columna { display: none; } .columna.visible { display: block; } .cruces { display: grid; gap: var(--e4); margin-top: var(--e3); align-items: start; }
  .hueco { width: 100%; min-height: 96px; padding: var(--e4); display: grid; place-content: center; justify-items: center; gap: var(--e2); text-align: center; color: var(--texto-2); border: 2px dashed var(--linea-control); }
  .oro { background: var(--acento); color: var(--sobre-acento); border-style: none; } .oro strong { font-size: 2.25rem; } .remate .hueco { min-height: 180px; }
  @media (min-width: 640px) { .cruces { grid-template-columns: repeat(2, minmax(0,1fr)); } }
  @media (min-width: 1024px) {
    .lados { grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 56px; align-items: start; }
    .rondas { display: none; } .cuadro { --hueco: 28px; display: flex; gap: calc(var(--hueco) * 2); overflow-x: auto; padding: 4px 4px var(--e4); }
    .columna, .columna.visible { display: flex; flex-direction: column; flex: 1 0 260px; min-width: 0; } .remate { flex-basis: 200px; }
    /* Filas de igual alto: el centro de cada cruce coincide con el de los dos que lo alimentan */
    .cruces { flex: 1; grid-template-columns: minmax(0,1fr); grid-auto-rows: 1fr; gap: 0; }
    .celda { position: relative; height: 100%; padding: 10px 0; display: flex; flex-direction: column; justify-content: center; }
    .columna:not(:last-child) .celda::after, .columna:not(:first-child) .celda::before { content: ''; position: absolute; width: var(--hueco); border: 0 solid var(--marca-texto); }
    .columna:not(:last-child) .celda::after { left: 100%; top: 50%; border-top-width: 3px; }
    .celda.union:nth-child(odd)::after { bottom: 0; border-right-width: 3px; }
    .celda.union:nth-child(even)::after { top: 0 !important; bottom: 50%; border-top-width: 0 !important; border-bottom-width: 3px; border-right-width: 3px; }
    .columna:not(:first-child) .celda::before { right: 100%; top: 50%; border-top-width: 3px; }
  }
</style>
