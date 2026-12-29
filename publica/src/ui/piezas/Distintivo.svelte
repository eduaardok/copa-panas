<script lang="ts">
  import type { Config, Estilo } from '../../datos/esquema';
  import { textoSobre } from '../../datos/colores';
  import Icono from './Icono.svelte';
  let { estilo, formato }: { estilo: Estilo; formato: Config['formato'] } = $props();
  const ICONO = { liga: 'tabla', eliminacion: 'llave', grupos_eliminacion: 'copa' } as const;
</script>
{#if estilo.logo}<img src={estilo.logo} alt="" width="52" height="52" />
{:else}<span aria-hidden="true" style:background={estilo.primario} style:color={textoSobre(estilo.primario)} style:border-color={estilo.acento}><Icono nombre={ICONO[formato]} tam={28} /></span>{/if}
<style>
  img { object-fit: contain; flex: none; border-radius: 12px; }
  span { width: 52px; height: 52px; flex: none; display: grid; place-items: center; border-radius: 12px; border-bottom: 5px solid; }
</style>
