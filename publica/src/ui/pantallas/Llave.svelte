<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { alternarClasificado, confirmarCruces, definirClasificados, general, nombreDeRonda, prepararCruces, volverAGrupos } from '../../datos/torneo';
  import { global, intercambiarLugares, legsDe, mezclar, nombreRonda, tamanoCuadro, validarCruces } from '../../motor';
  import { avisar, confirmar, modificar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import DialogoPartido from '../piezas/DialogoPartido.svelte';
  import FilaPartido from '../piezas/FilaPartido.svelte';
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
  <p class="nota">La llave se arma cuando terminan los grupos.</p>
{:else if t.fase === 'clasificados'}
  {#if soloLectura}<p class="nota">El organizador está armando la llave.</p>{:else}
  <div class="lados">
    {#if conGrupos}
      <section class="pila">
        <h2>Clasificados ({t.clasificados.length})</h2>
        <ul class="tarjeta lista">
          {#each orden as s, i (s.id)}
            <li><label class="interruptor"><input type="checkbox" checked={t.clasificados.includes(s.id)} onchange={() => modificar(t.id, x => alternarClasificado(x, s.id))} />
              <span class="crece corta">{i + 1}. {nombre(s.id)}</span><span class="suave chico">{s.puesto + 1}.º {s.grupoNombre}, {s.pts} pts</span></label></li>
          {/each}
        </ul>
        <button class="boton simple" style="justify-self:start" type="button" onclick={() => { if (modificar(t.id, volverAGrupos)) ir(`/torneo/${t.id}`); }}><Icono nombre="atras" />Volver a grupos</button>
      </section>
    {/if}
    <section class="pila">
      <h2>Primera ronda{t.borradorCruces.length ? `: ${nombreRonda(0, t.borradorCruces.length)}` : ''}</h2>
      {#if t.clasificados.length < 2}<p class="nota mal">Elige al menos 2 jugadores.</p>{:else}
        <p class="suave chico">{pases ? `${pases === 1 ? 'Hay 1 pase directo' : `Hay ${pases} pases directos`} a la siguiente ronda. ` : ''}Al cambiar un lugar, los dos jugadores se intercambian.</p>
        <ol class="rejilla uno">
          {#each t.borradorCruces as c, i (i)}
            <li class="tarjeta cruce"><h3 class="suave">Cruce {i + 1}</h3>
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
  <div class="opciones rondas" role="group" aria-label="Ronda">
    {#each rondas as r (r)}<label><input type="radio" name="ronda" checked={r === ronda} onchange={() => { elegida = r; }} /><span>{nombreDeRonda(t, r)}</span></label>{/each}
  </div>
  <div class="cuadro">
    {#each rondas as r (r)}
      <section class={['columna', { visible: r === ronda }]} aria-label={nombreDeRonda(t, r)}>
        <h2>{nombreDeRonda(t, r)}</h2>
        <div class="cruces">
          {#each t.cruces.filter(c => c.ronda === r) as c (c.id)}
            {const legs = $derived(legsDe(t.partidosEliminacion, c.id))}
            <div class="pila-s">
              {#if !c.visitanteId}<div class="tarjeta pase"><strong class="corta">{nombre(c.localId)}</strong><span>Pase directo</span></div>{/if}
              {#each legs as p (p.id)}<FilaPartido {t} partido={p} nota={legs.length > 1 ? (p.leg === 1 ? 'Ida' : 'Vuelta') : ''} abrir={soloLectura ? undefined : () => { abierto = p.id; }} />{/each}
              {#if legs.length > 1 && legs.some(l => l.jugado)}{const x = $derived(global(legs))}<p class="suave chico">Global: {nombre(c.localId)} {x.a}-{x.b} {nombre(c.visitanteId)}</p>{/if}
            </div>
          {/each}
        </div>
      </section>
    {/each}
  </div>
  {#if !soloLectura}<button class="boton simple" style="margin-top:24px" type="button" onclick={rehacer}>Rehacer la llave</button>{/if}
{/if}
{#if abierto}{#key abierto}<DialogoPartido {t} partidoId={abierto} cerrar={() => { abierto = null; }} />{/key}{/if}
<style>
  .lados { display: grid; gap: 32px; } .lista { padding: 4px 16px; } .lista li + li { border-top: 1px solid var(--borde); }
  .cruce { display: grid; gap: 8px; align-content: start; } .pase { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-height: 48px; padding: 8px 14px; color: var(--texto-2); border: 1px dashed var(--borde-control); border-radius: 12px; } .pase strong { color: var(--texto); }
  .rondas { margin-bottom: 16px; } .columna { display: none; } .columna.visible { display: block; } .cruces { display: grid; gap: 16px; margin-top: 12px; }
  @media (min-width: 640px) { .cruces { grid-template-columns: repeat(2, minmax(0,1fr)); } }
  @media (min-width: 1024px) {
    .lados { grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 40px; align-items: start; }
    .rondas { display: none; } .cuadro { display: flex; gap: 16px; overflow-x: auto; padding: 4px 4px 12px; }
    .columna, .columna.visible { display: flex; flex-direction: column; flex: 1 0 256px; max-width: 420px; } .cruces { flex: 1; grid-template-columns: minmax(0,1fr); align-content: space-around; }
  }
</style>
