<script lang="ts">
  import type { Estilo } from '../../datos/esquema';
  import { avisar } from '../estado.svelte';
  import { reducirLogo } from '../logo';
  let { estilo, cambiar }: { estilo: Estilo; cambiar: (e: Estilo) => void } = $props();
  const COLORES = [['primario', 'Botones'], ['acento', 'Destacados'], ['secundario', 'Franja']] as const;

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
  .subir:focus-within { outline: 3px solid var(--acento-texto); outline-offset: 2px; }
  img { object-fit: contain; border-radius: 12px; }
</style>
