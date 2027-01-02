<script lang="ts">
  import { tick } from 'svelte';
  import { buscarEquipos, sinTildes } from '../../datos/buscar';
  import { LIMITES } from '../../datos/esquema';
  import Icono from './Icono.svelte';
  /* Campo con lista (spec 018): se toca para elegir o se escribe para filtrar.
     Lo escrito siempre vale, aunque no esté en la lista. */
  let { valor, equipos, etiqueta, cambiar }: { valor: string; equipos: string[]; etiqueta: string; cambiar: (equipo: string) => void } = $props();
  const id = $props.id();
  let abierta = $state(false);
  let filtrar = $state(false);
  let activa = $state(-1);
  let arriba = $state(false);
  let caja: HTMLElement;
  let lista = $state<HTMLElement>();
  // Al tocar un campo ya lleno se ven todos, para poder cambiar de equipo
  const opciones = $derived(filtrar ? buscarEquipos(equipos, valor) : equipos);
  const visible = $derived(abierta && opciones.length > 0);
  const esActual = (equipo: string) => sinTildes(equipo) === sinTildes(valor);

  async function mostrar(conFiltro: boolean) {
    filtrar = conFiltro;
    activa = -1;
    if (abierta && conFiltro) return;
    abierta = true;
    ubicar();
    await tick();
    lista?.scrollIntoView({ block: 'nearest' });
    const actual = lista?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (actual && lista) lista.scrollTop = actual.offsetTop;
  }
  /** Se abre hacia arriba si abajo la taparía el pie fijo o el teclado del celular. */
  function ubicar() {
    const ALTO = 280, PIE = 90, CABECERA = 64;
    const { top, bottom } = caja.getBoundingClientRect();
    const vista = window.visualViewport;
    const piso = Math.min(innerHeight - PIE, vista ? vista.offsetTop + vista.height : Infinity);
    const sobra = document.documentElement.scrollHeight - innerHeight - scrollY;
    arriba = bottom + ALTO > piso + sobra && top - CABECERA > piso - bottom;
  }
  $effect(() => {
    const vista = window.visualViewport;
    if (!visible || !vista) return;
    vista.addEventListener('resize', ubicar);
    return () => vista.removeEventListener('resize', ubicar);
  });
  const cerrar = () => { abierta = false; activa = -1; };
  function elegir(equipo: string) { cambiar(equipo); cerrar(); }
  async function mover(paso: number) {
    if (!visible) await mostrar(false);
    const n = opciones.length;
    if (!n) return;
    activa = activa < 0 ? (paso > 0 ? 0 : n - 1) : (activa + paso + n) % n;
    await tick();
    lista?.children[activa]?.scrollIntoView({ block: 'nearest' });
  }
  function alTeclear(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mover(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter' && visible && activa >= 0) { e.preventDefault(); elegir(opciones[activa]!); }
    else if (e.key === 'Escape' && visible) { e.preventDefault(); cerrar(); }
  }
</script>
<div class="elige" bind:this={caja}>
  <input class="equipo" role="combobox" aria-expanded={visible} aria-controls="{id}-lista" aria-autocomplete="list" aria-activedescendant={visible && activa >= 0 ? `${id}-${activa}` : undefined}
    aria-label={etiqueta} placeholder="Equipo" autocomplete="off" maxlength={LIMITES.equipo} value={valor}
    oninput={e => { cambiar(e.currentTarget.value); mostrar(true); }} onclick={() => { if (!abierta) mostrar(false); }} onkeydown={alTeclear} onblur={cerrar} />
  <span class={['flecha', { girada: visible }]}><Icono nombre="abajo" tam={14} /></span>
  {#if visible}
    <!-- El foco se queda en el campo: las teclas se atienden ahí -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
    <ul id="{id}-lista" class={{ arriba }} role="listbox" aria-label={etiqueta} bind:this={lista} onmousedown={e => e.preventDefault()}>
      {#each opciones as equipo, i (equipo)}
        <li id="{id}-{i}" role="option" aria-selected={esActual(equipo)} class={{ activa: i === activa }} onclick={() => elegir(equipo)}>{equipo}</li>
      {/each}
    </ul>
  {/if}
</div>
<style>
  .elige { position: relative; flex: 1; min-width: 0; }
  input { width: 100%; height: 48px; padding: 0 24px 0 6px; border: 0; border-radius: var(--radio); background: none; font-size: max(16px, 1rem); text-overflow: ellipsis; }
  input:focus-visible { outline-offset: -3px; } input::placeholder { color: var(--texto-2); opacity: 1; }
  .flecha { position: absolute; right: 4px; top: 50%; display: grid; margin-top: -7px; color: var(--texto-2); pointer-events: none; transition: transform var(--toque) var(--salida); } .girada { transform: scaleY(-1); }
  ul { position: absolute; z-index: 10; top: 100%; right: 0; min-width: 100%; width: max-content; max-width: min(300px, calc(100vw - 32px)); max-height: 276px; overflow-y: auto; overscroll-behavior: contain; background: var(--mas-alto); border: 2px solid var(--texto); border-radius: var(--radio); }
  ul.arriba { top: auto; bottom: 100%; }
  li { min-height: 46px; padding: 10px 14px; display: flex; align-items: center; font-weight: 600; overflow-wrap: anywhere; cursor: pointer; } li + li { border-top: 1px solid var(--linea); }
  li[aria-selected='true'] { background: var(--marca); color: var(--tinta); font-style: italic; font-weight: 800; }
  li.activa { outline: 3px solid var(--foco); outline-offset: -3px; } li.activa[aria-selected='true'] { outline-color: var(--tinta); }
  @media (hover: hover) and (pointer: fine) { li:not([aria-selected='true']):hover { background: var(--alto); } }
  @media (prefers-reduced-motion: reduce) { .flecha { transition: none; } }
</style>
