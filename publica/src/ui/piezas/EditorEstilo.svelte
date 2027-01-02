<script lang="ts">
  import type { Estilo } from '../../datos/esquema';
  import { PALETAS } from '../../datos/colores';
  import { avisar } from '../estado.svelte';
  import { reducirLogo } from '../logo';
  import Escudo from './Escudo.svelte';
  let { estilo, cambiar }: { estilo: Estilo; cambiar: (e: Estilo) => void } = $props();
  const COLORES = [['primario', 'Escudo'], ['secundario', 'Franja'], ['acento', 'Campeón']] as const;

  const grupo = $props.id();

  async function elegir(e: Event & { currentTarget: HTMLInputElement }) {
    const entrada = e.currentTarget;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    try {
      cambiar({ ...estilo, logo: await reducirLogo(archivo) });
    } catch {
      avisar('No se pudo usar esa imagen. Prueba con otra en JPG o PNG.', 'mal');
    }
  }
</script>
<div class="pila">
  <p class="suave chico">Se ven en el escudo, en las franjas de arriba y en la pantalla del campeón.</p>
  <fieldset><legend>Combinaciones listas</legend>
    <div class="paletas elegir">{#each PALETAS as p (p.nombre)}
      <label><input type="radio" name={grupo} checked={COLORES.every(([k]) => p.colores[k] === estilo[k])} onchange={() => cambiar({ ...estilo, ...p.colores })} /><span><Escudo estilo={{ ...p.colores, logo: '' }} nombre={p.nombre} tam={44} />{p.nombre}</span></label>
    {/each}</div></fieldset>
  <div class="colores">
    {#each COLORES as [k, texto] (k)}
      <label class="campo"><span>{texto}</span><input type="color" value={estilo[k]} onchange={e => cambiar({ ...estilo, [k]: e.currentTarget.value })} /></label>
    {/each}
  </div>
  <div class="fila">
    {#if estilo.logo}<img src={estilo.logo} alt="Logo actual" width="56" height="56" />{/if}
    <label class="boton subir">{estilo.logo ? 'Cambiar logo' : 'Agregar logo'}<input class="oculto-visual" type="file" accept="image/*" onchange={elegir} /></label>
    {#if estilo.logo}<button class="boton simple" type="button" onclick={() => cambiar({ ...estilo, logo: '' })}>Quitar</button>{/if}
  </div>
</div>
<style>
.colores { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--e2); }
  input[type='color'] { width: 100%; height: 50px; padding: 4px; border: 2px solid var(--linea-control); border-radius: var(--radio); background: none; cursor: pointer; }
  .subir:focus-within { outline: 3px solid var(--foco); outline-offset: 3px; }
  .paletas { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: var(--e2); }
  .paletas span { height: 100%; display: grid; justify-items: center; align-content: start; gap: 6px; padding: var(--e3) 4px 10px; text-align: center; font-size: var(--t-chico); line-height: 1.25; border: 2px solid var(--linea); border-radius: var(--radio); }
  .paletas input:checked + span { border-color: var(--texto); font-weight: 800; box-shadow: inset 0 0 0 1px var(--texto); }
  img { object-fit: contain; border-radius: var(--radio); }
</style>
