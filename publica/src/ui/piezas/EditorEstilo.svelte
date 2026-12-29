<script lang="ts">
  import type { Estilo } from '../../datos/esquema';
  import { PALETAS } from '../../datos/colores';
  import { avisar } from '../estado.svelte';
  import { reducirLogo } from '../logo';
  let { estilo, cambiar }: { estilo: Estilo; cambiar: (e: Estilo) => void } = $props();
  const COLORES = [['primario', 'Principal'], ['acento', 'Campeón'], ['secundario', 'Franja']] as const;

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
  <fieldset><legend>Combinaciones listas</legend>
    <div class="paletas">{#each PALETAS as p (p.nombre)}
      <label><input type="radio" name={grupo} checked={COLORES.every(([k]) => p.colores[k] === estilo[k])} onchange={() => cambiar({ ...estilo, ...p.colores })} /><span><i aria-hidden="true" style="background:linear-gradient(90deg,{p.colores.primario} 60%,{p.colores.secundario} 60% 80%,{p.colores.acento} 80%)"></i>{p.nombre}</span></label>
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
  .colores { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  input[type='color'] { width: 100%; height: 48px; padding: 4px; border: 1px solid var(--borde-control); border-radius: 12px; background: var(--tarjeta); cursor: pointer; }
  .subir:focus-within { outline: 3px solid var(--foco); outline-offset: 2px; }
  .paletas { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; } .paletas label { position: relative; } .paletas input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .paletas span { display: grid; gap: 6px; padding: 6px 6px 8px; text-align: center; border: 2px solid var(--borde); border-radius: 12px; } .paletas i { height: 32px; border-radius: 7px; }
  .paletas input:checked + span { border-color: var(--texto); font-weight: 600; } .paletas input:focus-visible + span { outline: 3px solid var(--foco); outline-offset: 2px; }
  img { object-fit: contain; border-radius: 12px; }
</style>
