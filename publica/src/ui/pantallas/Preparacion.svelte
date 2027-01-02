<script lang="ts">
  import { LIMITES, type Torneo } from '../../datos/esquema';
  import { ajustarGrupos, empezar, faltaParaEmpezar, letraGrupo, moverAGrupo, nuevoJugador, sinGrupo, sortearEquipos, sortearGrupos } from '../../datos/torneo';
  import { tick } from 'svelte';
  import { sugerirNumGrupos } from '../../motor';
  import { confirmar, datos, modificar, recordarJugadores } from '../estado.svelte';
  import { PLANTILLAS_INCLUIDAS } from '../../datos/plantillas';
  import { repartir } from '../mover';
  import CampoEquipo from '../piezas/CampoEquipo.svelte';
  import EditorEquipos from '../piezas/EditorEquipos.svelte';
  import EditorEstilo from '../piezas/EditorEstilo.svelte';
  import EditorReglas from '../piezas/EditorReglas.svelte';
  import Icono from '../piezas/Icono.svelte';
  let { t }: { t: Torneo } = $props();
  const cambiar = (f: (x: Torneo) => Torneo) => modificar(t.id, f);

  // Bajo 1024 px se ve un paso a la vez; en escritorio, todos
  const pasos = $derived(['Jugadores', 'Reglas', ...(t.config.formato === 'grupos_eliminacion' ? ['Grupos'] : [])]);
  let elegido = $state(0);
  const paso = $derived(Math.min(elegido, pasos.length - 1));
  const ultimo = $derived(paso === pasos.length - 1);
  let cuerpo: HTMLElement;
  async function irAPaso(i: number) {
    elegido = i;
    await tick();
    scrollTo(0, 0);
    cuerpo.querySelector<HTMLElement>('.paso.visible h2')?.focus({ preventScroll: true });
  }

  let numElegido = $state<number | null>(null);
  let cabezas = $state<Record<number, string>>({});
  let lista = $state<HTMLElement>();
  let zonaGrupos = $state<HTMLElement>();
  const maxGrupos = $derived(Math.max(1, Math.floor(t.jugadores.length / 2)));
  const numGrupos = $derived(Math.min(maxGrupos, numElegido ?? (t.grupos.length || sugerirNumGrupos(t.jugadores.length))));
  const falta = $derived(faltaParaEmpezar(t));
  const usados = $derived(new Set(t.jugadores.map(j => j.nombre.trim().toLowerCase())));
  const anteriores = $derived(datos.conocidos.filter(n => !usados.has(n.toLowerCase())).slice(0, 24));
  const sueltos = $derived(sinGrupo(t));
  // Sin lista propia, se sugieren los equipos de las plantillas incluidas
  const sugeridos = $derived([...new Set(t.equipos.length ? t.equipos : PLANTILLAS_INCLUIDAS.flatMap(p => p.equipos))]);
  const nombreDe = (id: string) => t.jugadores.find(j => j.id === id)?.nombre.trim() || 'Sin nombre';

  function agregar(nombre = '') {
    const cantidad = t.jugadores.length;
    if (cantidad >= LIMITES.jugadores) return;
    // Reutiliza una fila vacía antes de crear otra
    cambiar(x => {
      const vacia = nombre ? x.jugadores.findIndex(j => !j.nombre.trim()) : -1;
      return { ...x, jugadores: vacia >= 0 ? x.jugadores.map((j, i) => (i === vacia ? { ...j, nombre } : j)) : [...x.jugadores, nuevoJugador(nombre)] };
    });
    if (!nombre) enfocar(cantidad);
  }
  const enfocar = (i: number) => setTimeout(() => lista?.querySelectorAll<HTMLInputElement>('input.nombre')[i]?.focus());
  function alTeclear(e: KeyboardEvent, i: number) {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    if (i < t.jugadores.length - 1) enfocar(i + 1);
    else agregar();
  }
  const editar = (id: string, c: { nombre?: string; equipo?: string }) => cambiar(x => ({ ...x, jugadores: x.jugadores.map(j => (j.id === id ? { ...j, ...c } : j)) }));
  function quitar(id: string) {
    cambiar(x => ajustarGrupos({ ...x, jugadores: x.jugadores.filter(j => j.id !== id) }));
    cabezas = Object.fromEntries(Object.entries(cabezas).filter(([, v]) => v !== id));
  }
  function cambiarNum(d: number) {
    numElegido = Math.max(1, Math.min(maxGrupos, numGrupos + d));
    cabezas = Object.fromEntries(Object.entries(cabezas).filter(([g]) => Number(g) < numElegido!));
  }
  async function sortear() {
    if (t.grupos.length && !(await confirmar('¿Sortear otra vez?', 'Los grupos actuales se reemplazan.', 'Sortear'))) return;
    cambiar(x => sortearGrupos(x, numGrupos, cabezas));
    await tick();
    repartir(zonaGrupos?.querySelectorAll<HTMLElement>('.sorteado') ?? []);
  }
  async function repartirEquipos() {
    cambiar(sortearEquipos);
    await tick();
    repartir(lista?.querySelectorAll<HTMLElement>('input.equipo') ?? []);
  }
  const armarVacios = () => cambiar(x => {
    const y = sortearGrupos({ ...x }, numGrupos);
    return { ...x, grupos: y.grupos.map(g => ({ ...g, jugadoresIds: [] })) };
  });
  function comenzar() {
    if (falta) return;
    if (cambiar(empezar)) recordarJugadores(t.jugadores.map(j => j.nombre));
  }
</script>
<nav aria-label="Pasos"><ol class="pasos">{#each pasos as x, i (x)}<li><button type="button" class={{ hecho: i < paso }} aria-current={i === paso ? 'step' : undefined} onclick={() => irAPaso(i)}>{x}</button></li>{/each}</ol></nav>
<div class="cuerpo" bind:this={cuerpo}>
  <div class="columna">
    <section class={['pila paso', { visible: paso === 0 }]}>
      <label class="campo"><span>Nombre del torneo</span><input class="entrada" maxlength={LIMITES.nombreTorneo} value={t.nombre} oninput={e => cambiar(x => ({ ...x, nombre: e.currentTarget.value }))} /></label>
      <div class="titular"><h2 tabindex="-1">{t.jugadores.length === 1 ? '1 jugador' : `${t.jugadores.length} jugadores`}</h2>
        <label class="interruptor"><input type="checkbox" checked={t.conEquipos} onchange={e => cambiar(x => ({ ...x, conEquipos: e.currentTarget.checked }))} />Con equipos</label></div>
      {#if t.jugadores.length}
        <ul bind:this={lista}>
          {#each t.jugadores as j, i (j.id)}
            <li class="jugador">
              <span class="marcador dorsal" aria-hidden="true">{i + 1}</span>
              <input class="nombre" placeholder="Nombre" aria-label="Nombre del jugador {i + 1}" autocomplete="off" maxlength={LIMITES.nombreJugador} value={j.nombre} oninput={e => editar(j.id, { nombre: e.currentTarget.value })} onkeydown={e => alTeclear(e, i)} />
              {#if t.conEquipos}<CampoEquipo valor={j.equipo} equipos={sugeridos} etiqueta="Equipo de {j.nombre || `jugador ${i + 1}`}" cambiar={equipo => editar(j.id, { equipo })} />{/if}
              <button class="boton icono simple" type="button" aria-label="Quitar a {j.nombre || `jugador ${i + 1}`}" onclick={() => quitar(j.id)}><Icono nombre="cerrar" tam={18} /></button>
            </li>
          {/each}
        </ul>
      {/if}
      <div class="fila envuelve">
        <button class="boton crece" type="button" disabled={t.jugadores.length >= LIMITES.jugadores} onclick={() => agregar()}><Icono nombre="mas" tam={18} />Agregar jugador</button>
        {#if t.conEquipos && t.jugadores.length > 1}<button class="boton crece" type="button" disabled={!t.equipos.length} onclick={repartirEquipos}><Icono nombre="sorteo" />Sortear equipos</button>{/if}
      </div>
      {#if t.conEquipos && t.equipos.length < t.jugadores.length && t.equipos.length > 0}<p class="suave chico">Hay menos equipos que jugadores: en el sorteo algunos se repetirán.</p>{/if}
      {#if anteriores.length && t.jugadores.length < LIMITES.jugadores}
        <div class="pila-s"><h3>De torneos anteriores</h3><div class="fichas">{#each anteriores as n (n)}<button class="ficha" type="button" onclick={() => agregar(n)}><Icono nombre="mas" tam={14} />{n}</button>{/each}</div></div>
      {/if}
    </section>
  </div>
  <div class="columna">
    <section class={['pila paso', { visible: paso === 1 }]}><h2 tabindex="-1">Reglas</h2><EditorReglas config={t.config} cambiar={config => cambiar(x => ({ ...x, config }))} />
      <div>{#if t.conEquipos}<details><summary>Lista de equipos</summary><EditorEquipos equipos={t.equipos} cambiar={equipos => cambiar(x => ({ ...x, equipos }))} /></details>{/if}
        <details><summary>Colores y logo</summary><EditorEstilo estilo={t.estilo} cambiar={estilo => cambiar(x => ({ ...x, estilo }))} /></details></div></section>
    {#if t.config.formato === 'grupos_eliminacion'}
      <section class={['pila paso', { visible: paso === 2 }]}>
        <h2 tabindex="-1">Grupos</h2>
        {#if t.jugadores.length < 2}<p class="suave">Primero agrega al menos 2 jugadores.</p>{:else}
        <div class="fila">
          <span class="crece">Cantidad de grupos</span>
          <button class="boton icono" type="button" aria-label="Un grupo menos" disabled={numGrupos <= 1} onclick={() => cambiarNum(-1)}><Icono nombre="menos" tam={20} /></button>
          <output class="marcador numero">{numGrupos}</output>
          <button class="boton icono" type="button" aria-label="Un grupo más" disabled={numGrupos >= maxGrupos} onclick={() => cambiarNum(1)}><Icono nombre="mas" tam={20} /></button>
        </div>
        <details>
          <summary>Fijar cabezas de grupo</summary>
          <div class="rejilla">
            {#each { length: numGrupos } as _, g}
              <label class="campo"><span>Grupo {letraGrupo(g)}</span><select class="entrada" value={cabezas[g] ?? ''} onchange={e => { const { [g]: _quitada, ...resto } = cabezas; cabezas = e.currentTarget.value ? { ...resto, [g]: e.currentTarget.value } : resto; }}>
                <option value="">Al azar</option>
                {#each t.jugadores.filter(j => cabezas[g] === j.id || !Object.values(cabezas).includes(j.id)) as j (j.id)}<option value={j.id}>{nombreDe(j.id)}</option>{/each}
              </select></label>
            {/each}
          </div>
        </details>
        <div class="fila envuelve">
          <button class="boton crece" type="button" onclick={sortear}><Icono nombre="sorteo" />Sortear grupos</button>
          {#if !t.grupos.length}<button class="boton crece" type="button" onclick={armarVacios}>Armarlos a mano</button>{/if}
        </div>
        {#if t.grupos.length && t.grupos.length !== numGrupos}<p class="nota">Sortea otra vez para usar {numGrupos} {numGrupos === 1 ? 'grupo' : 'grupos'}.</p>{/if}
        {#if t.grupos.length}
          <div class="rejilla" bind:this={zonaGrupos}>
            {#each [...t.grupos, ...(sueltos.length ? [{ id: '', nombre: 'Sin grupo', jugadoresIds: sueltos.map(j => j.id) }] : [])] as g (g.id)}
              <div class="grupo"><h3 class="marcador">{g.nombre}</h3>
                {#each g.jugadoresIds as id (id)}
                  <label class="fila sorteado"><span class="crece entera">{nombreDe(id)}</span><span class="oculto-visual">Grupo de {nombreDe(id)}</span>
                    <select class="entrada mover" value={g.id} onchange={e => cambiar(x => moverAGrupo(x, id, e.currentTarget.value || null))}><option value="">–</option>{#each t.grupos as o, i (o.id)}<option value={o.id}>{letraGrupo(i)}</option>{/each}</select></label>
                {:else}<p class="suave chico">Vacío</p>{/each}
              </div>
            {/each}
          </div>
        {/if}{/if}
      </section>
    {/if}
  </div>
</div>
<div class="pie"><div class="dentro">
  <p class={['crece chico', { espera: !ultimo }]} id="falta" role="status">{falta ?? 'Las reglas quedan fijas al empezar.'}</p>
  {#if !ultimo}<button class="boton primario seguir" type="button" onclick={() => irAPaso(paso + 1)}>Seguir con {pasos[paso + 1] === 'Reglas' ? 'las reglas' : 'los grupos'}</button>{/if}
  <button class={['boton primario', { espera: !ultimo }]} type="button" aria-describedby="falta" disabled={!!falta} onclick={comenzar}>Empezar</button>
</div></div>
<style>
/* Pasos */
  .pasos { display: flex; gap: 6px; margin: -8px 0 var(--e5); padding: 0 4px; } .pasos li { flex: 1 1 0; min-width: 0; }
  .pasos button { position: relative; isolation: isolate; width: 100%; min-height: 48px; padding: 0 var(--e2); border: 0; background: none; font-weight: 600; color: var(--texto-2); cursor: pointer; }
  .pasos button::before { content: ''; position: absolute; z-index: -1; inset: 0; border: 2px solid var(--linea-control); border-radius: var(--radio); transform: skewX(var(--inclina)); }
  .pasos .hecho { color: var(--texto); } .pasos .hecho::before { border-color: var(--texto); }
  .pasos [aria-current] { color: var(--tinta); font-style: italic; font-weight: 800; } .pasos [aria-current]::before { background: var(--marca); border-color: var(--marca); }
  :global([data-tema='claro']) .pasos [aria-current]::before { border-color: var(--tinta); }
  .paso { display: none; } .paso.visible { display: grid; } h2:focus { outline: none; } .columna { min-width: 0; }
  .titular { align-items: center; } .numero { font-size: 2.25rem; min-width: 44px; text-align: center; }

  /* Jugadores: una línea por persona, con su dorsal */
  .jugador { display: flex; align-items: center; gap: 6px; min-height: 54px; border-bottom: 1px solid var(--linea); } ul:has(> .jugador) { border-top: 1px solid var(--linea); }
  .dorsal { width: 38px; flex: none; font-size: var(--t-grande); color: var(--texto-2); } .jugador:focus-within .dorsal { color: var(--marca-texto); }
  .jugador input { flex: 1; min-width: 0; height: 48px; padding: 0 6px; border: 0; border-radius: var(--radio); background: none; font-size: max(16px, 1rem); text-overflow: ellipsis; } .jugador .nombre { flex-grow: 1.15; font-weight: 600; } .jugador input:focus-visible { outline-offset: -3px; }
  .jugador input::placeholder { color: var(--texto-2); font-weight: 400; opacity: 1; } .jugador .boton { width: 44px; margin-right: -8px; }

  /* Grupos */
  .grupo { min-width: 0; padding-top: var(--e3); border-top: 4px solid var(--marca-texto); } .grupo h3 { font-size: var(--t-grande); margin-bottom: var(--e1); } .grupo label { min-height: 54px; border-bottom: 1px solid var(--linea); font-weight: 600; }
  .mover { width: 4.75rem; min-height: 44px; height: auto; padding-block: 8px; flex: none; }

  /* Pie fijo */
  .pie { position: fixed; inset: auto 0 0; z-index: 20; background: var(--fondo); border-top: 1px solid var(--linea); padding: var(--e3) var(--e4) calc(var(--e3) + var(--abajo)); } .dentro { max-width: 1152px; margin: 0 auto; display: flex; align-items: center; gap: var(--e4); } .seguir { flex: 1; }
  @media (max-width: 359.9px) { .pasos button { padding: 0 2px; font-size: var(--t-chico); } }
  @media (max-width: 1023.9px) { .espera { display: none; } }
  @media (min-width: 640px) and (max-width: 1023.9px) { .pasos, .cuerpo { max-width: 720px; margin-inline: auto; } }
  @media (min-width: 1024px) {
    .pasos, .seguir { display: none; } .paso, .paso.visible { display: grid; } .paso + .paso { margin-top: var(--e7); }
    .cuerpo { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 64px; align-items: start; padding-bottom: 72px; } #falta { text-align: right; }
  }
</style>
