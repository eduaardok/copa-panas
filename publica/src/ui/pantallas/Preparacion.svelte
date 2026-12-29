<script lang="ts">
  import { LIMITES, type Torneo } from '../../datos/esquema';
  import { ajustarGrupos, empezar, faltaParaEmpezar, letraGrupo, moverAGrupo, nuevoJugador, sinGrupo, sortearEquipos, sortearGrupos } from '../../datos/torneo';
  import { sugerirNumGrupos } from '../../motor';
  import { confirmar, datos, modificar, recordarJugadores } from '../estado.svelte';
  import EditorEquipos from '../piezas/EditorEquipos.svelte';
  import EditorEstilo from '../piezas/EditorEstilo.svelte';
  import EditorReglas from '../piezas/EditorReglas.svelte';
  import Icono from '../piezas/Icono.svelte';
  let { t }: { t: Torneo } = $props();
  const cambiar = (f: (x: Torneo) => Torneo) => modificar(t.id, f);

  let numElegido = $state<number | null>(null);
  let cabezas = $state<Record<number, string>>({});
  let lista = $state<HTMLElement>();
  const maxGrupos = $derived(Math.max(1, Math.floor(t.jugadores.length / 2)));
  const numGrupos = $derived(Math.min(maxGrupos, numElegido ?? (t.grupos.length || sugerirNumGrupos(t.jugadores.length))));
  const falta = $derived(faltaParaEmpezar(t));
  const usados = $derived(new Set(t.jugadores.map(j => j.nombre.trim().toLowerCase())));
  const anteriores = $derived(datos.conocidos.filter(n => !usados.has(n.toLowerCase())).slice(0, 24));
  const sueltos = $derived(sinGrupo(t));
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
<div class="cuerpo">
  <div class="pila" style="gap:32px">
    <section class="pila">
      <label class="campo"><span>Nombre del torneo</span><input class="entrada" maxlength={LIMITES.nombreTorneo} value={t.nombre} oninput={e => cambiar(x => ({ ...x, nombre: e.currentTarget.value }))} /></label>
    </section>
    <section class="pila">
      <h2>Jugadores ({t.jugadores.length})</h2>
      <label class="interruptor"><input type="checkbox" checked={t.conEquipos} onchange={e => cambiar(x => ({ ...x, conEquipos: e.currentTarget.checked }))} />Cada jugador usa un equipo</label>
      {#if t.jugadores.length}
        <ul class="pila-s" bind:this={lista}>
          {#each t.jugadores as j, i (j.id)}
            <li class={['jugador', { con: t.conEquipos }]}>
              <span class="marcador suave">{i + 1}</span>
              <input class="entrada nombre" placeholder="Nombre" aria-label="Nombre del jugador {i + 1}" autocomplete="off" maxlength={LIMITES.nombreJugador} value={j.nombre} oninput={e => editar(j.id, { nombre: e.currentTarget.value })} onkeydown={e => alTeclear(e, i)} />
              {#if t.conEquipos}<input class="entrada equipo" placeholder="Equipo" aria-label="Equipo de {j.nombre || `jugador ${i + 1}`}" list="equipos-{t.id}" autocomplete="off" maxlength={LIMITES.equipo} value={j.equipo} oninput={e => editar(j.id, { equipo: e.currentTarget.value })} />{/if}
              <button class="boton icono simple" type="button" aria-label="Quitar a {j.nombre || `jugador ${i + 1}`}" onclick={() => quitar(j.id)}><Icono nombre="cerrar" /></button>
            </li>
          {/each}
        </ul>
      {/if}
      <datalist id="equipos-{t.id}">{#each t.equipos as e}<option value={e}></option>{/each}</datalist>
      <div class="fila" style="flex-wrap:wrap">
        <button class="boton crece" type="button" disabled={t.jugadores.length >= LIMITES.jugadores} onclick={() => agregar()}><Icono nombre="mas" />Agregar jugador</button>
        {#if t.conEquipos && t.jugadores.length > 1}<button class="boton crece" type="button" disabled={!t.equipos.length} onclick={() => cambiar(sortearEquipos)}><Icono nombre="sorteo" />Sortear equipos</button>{/if}
      </div>
      {#if t.conEquipos && t.equipos.length < t.jugadores.length && t.equipos.length > 0}<p class="suave chico">Hay menos equipos que jugadores: en el sorteo algunos se repetirán.</p>{/if}
      {#if anteriores.length && t.jugadores.length < LIMITES.jugadores}
        <div class="pila-s"><h3>De torneos anteriores</h3><div class="fichas">{#each anteriores as n (n)}<button class="ficha" type="button" onclick={() => agregar(n)}><Icono nombre="mas" tam={16} />{n}</button>{/each}</div></div>
      {/if}
    </section>
  </div>
  <div class="pila" style="gap:32px">
    <section class="pila"><h2>Reglas</h2><EditorReglas config={t.config} cambiar={config => cambiar(x => ({ ...x, config }))} /></section>
    {#if t.config.formato === 'grupos_eliminacion' && t.jugadores.length >= 2}
      <section class="pila">
        <h2>Grupos</h2>
        <div class="fila">
          <span class="crece">Cantidad de grupos</span>
          <button class="boton icono" type="button" aria-label="Un grupo menos" disabled={numGrupos <= 1} onclick={() => cambiarNum(-1)}><Icono nombre="menos" /></button>
          <output class="marcador" style="font-size:28px">{numGrupos}</output>
          <button class="boton icono" type="button" aria-label="Un grupo más" disabled={numGrupos >= maxGrupos} onclick={() => cambiarNum(1)}><Icono nombre="mas" /></button>
        </div>
        <details>
          <summary>Fijar cabezas de grupo</summary>
          <div class="rejilla" style="margin-top:8px">
            {#each { length: numGrupos } as _, g}
              <label class="campo"><span>Grupo {letraGrupo(g)}</span><select class="entrada" value={cabezas[g] ?? ''} onchange={e => { const { [g]: _quitada, ...resto } = cabezas; cabezas = e.currentTarget.value ? { ...resto, [g]: e.currentTarget.value } : resto; }}>
                <option value="">Al azar</option>
                {#each t.jugadores.filter(j => cabezas[g] === j.id || !Object.values(cabezas).includes(j.id)) as j (j.id)}<option value={j.id}>{nombreDe(j.id)}</option>{/each}
              </select></label>
            {/each}
          </div>
        </details>
        <div class="fila" style="flex-wrap:wrap">
          <button class="boton crece" type="button" onclick={sortear}><Icono nombre="sorteo" />Sortear grupos</button>
          {#if !t.grupos.length}<button class="boton crece" type="button" onclick={armarVacios}>Armarlos a mano</button>{/if}
        </div>
        {#if t.grupos.length && t.grupos.length !== numGrupos}<p class="nota">Sortea otra vez para usar {numGrupos} {numGrupos === 1 ? 'grupo' : 'grupos'}.</p>{/if}
        {#if t.grupos.length}
          <div class="rejilla">
            {#each [...t.grupos, ...(sueltos.length ? [{ id: '', nombre: 'Sin grupo', jugadoresIds: sueltos.map(j => j.id) }] : [])] as g (g.id)}
              <div class="tarjeta pila-s"><h3>{g.nombre}</h3>
                {#each g.jugadoresIds as id (id)}
                  <label class="fila"><span class="crece corta">{nombreDe(id)}</span><span class="oculto-visual">Grupo de {nombreDe(id)}</span>
                    <select class="entrada mover" value={g.id} onchange={e => cambiar(x => moverAGrupo(x, id, e.currentTarget.value || null))}><option value="">–</option>{#each t.grupos as o, i (o.id)}<option value={o.id}>{letraGrupo(i)}</option>{/each}</select></label>
                {:else}<p class="suave chico">Vacío</p>{/each}
              </div>
            {/each}
          </div>
        {/if}
      </section>
    {/if}
    <section class="pila">
      {#if t.conEquipos}<details><summary>Lista de equipos</summary><EditorEquipos equipos={t.equipos} cambiar={equipos => cambiar(x => ({ ...x, equipos }))} /></details>{/if}
      <details><summary>Colores y logo</summary><EditorEstilo estilo={t.estilo} cambiar={estilo => cambiar(x => ({ ...x, estilo }))} /></details>
    </section>
  </div>
</div>
<div class="pie"><div class="dentro">
  <p class="crece chico" id="falta" role="status">{falta ?? 'Las reglas quedan fijas al empezar.'}</p>
  <button class="boton primario" type="button" aria-describedby="falta" disabled={!!falta} onclick={comenzar}>Empezar</button>
</div></div>
<style>
  .cuerpo { display: grid; gap: 32px; padding-bottom: 24px; }
  .jugador { display: grid; grid-template-columns: 28px minmax(0,1fr) 48px; gap: 8px; align-items: center; }
  .jugador.con { grid-template-areas: 'n a x' '. e e'; } .jugador.con .equipo { grid-area: e; }
  .marcador { font-size: 20px; text-align: center; } .mover { width: 72px; flex: none; }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 600; cursor: pointer; color: var(--primario-texto); } summary::-webkit-details-marker { display: none; }
  summary::before { content: '+'; margin-right: 8px; font-size: 20px; } details[open] > summary::before { content: '–'; }
  .pie { position: fixed; inset: auto 0 0; z-index: 20; background: var(--fondo-medio); border-top: 1px solid var(--borde); padding: 12px 16px calc(12px + var(--abajo)); } .dentro { max-width: 1168px; margin: 0 auto; display: flex; align-items: center; gap: 16px; }
  @media (min-width: 640px) { .jugador.con { grid-template: none / 28px minmax(0,1fr) minmax(0,1fr) 48px; } .jugador.con .equipo { grid-area: auto; } }
  @media (min-width: 1024px) { .cuerpo { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 48px; padding-bottom: 72px; } }
</style>
