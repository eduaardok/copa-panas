<script lang="ts">
  import { abrirEnlaceEdicion } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  let { idPublico, secreto }: { idPublico: string; secreto: string } = $props();
  let error = $state('');
  async function abrir() {
    error = '';
    const r = await abrirEnlaceEdicion(idPublico, secreto);
    if ('id' in r) ir(`/torneo/${r.id}`, true); // reemplaza la dirección: el secreto no queda en el historial
    else error = r.motivo;
  }
  $effect(() => { void abrir(); });
</script>
{#if error}<div class="pila angosto"><h1>No se pudo abrir</h1><p class="nota mal" role="alert">{error}</p><button class="boton primario" type="button" onclick={abrir}>Reintentar</button><a class="boton" href="#/">Ir a mis torneos</a></div>
{:else}<p class="suave" role="status">Abriendo el torneo para editar…</p>{/if}
