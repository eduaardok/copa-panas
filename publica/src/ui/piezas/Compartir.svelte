<script lang="ts">
  import type { Registro } from '../../datos/almacen';
  import { avisar, compartir, confirmar, datos, dejarDeCompartir, sincronizarTorneo } from '../estado.svelte';
  import Icono from './Icono.svelte';
  let { r }: { r: Registro } = $props();
  let ocupado = $state(false);
  const base = location.origin + location.pathname;
  const ver = $derived(r.nube ? `${base}#/ver/${r.nube.idPublico}` : '');
  const editar = $derived(r.nube ? `${base}#/editar/${r.nube.idPublico}/${r.nube.secreto}` : '');
  const estado = $derived(datos.sincronia[r.torneo.id]);

  async function con(f: () => Promise<unknown>) {
    ocupado = true;
    try { await f(); } finally { ocupado = false; }
  }
  async function copiar(texto: string) {
    try { await navigator.clipboard.writeText(texto); avisar('Enlace copiado'); }
    catch { avisar('No se pudo copiar. Mantén presionado el enlace para copiarlo.', 'mal'); }
  }
  async function enviar(url: string) {
    if (!navigator.share) return copiar(url);
    try { await navigator.share({ title: r.torneo.nombre, url }); } catch { /* la persona cerró el menú */ }
  }
  async function parar() {
    if (await confirmar('¿Dejar de compartir?', 'Los enlaces dejarán de funcionar y se borrará la copia en la nube. Tu torneo sigue en este dispositivo.', 'Dejar de compartir')) await con(() => dejarDeCompartir(r.torneo.id));
  }
</script>
{#if !r.nube}
  <div class="pila">
    <p>Crea un enlace para que otros sigan el torneo y otro para editarlo desde más dispositivos.</p>
    <p class="nota">Quien tenga un enlace verá los nombres de los jugadores, los equipos y los resultados.</p>
    <button class="boton primario" type="button" disabled={ocupado} onclick={() => con(() => compartir(r.torneo.id))}><Icono nombre="compartir" />{ocupado ? 'Creando enlaces…' : 'Crear enlaces'}</button>
  </div>
{:else}
  <div class="pila">
    <p class="chico" role="status">
      {#if estado?.tipo === 'conflicto'}Hay otra versión del torneo.
      {:else if r.nube.pendiente}Hay cambios por subir.{estado?.tipo === 'pendiente' ? ` ${estado.motivo}` : ''}
      {:else}Todo está al día.{/if}
      {#if r.nube.pendiente || estado?.tipo === 'conflicto'}<button class="boton" type="button" onclick={() => sincronizarTorneo(r.torneo.id)}>{estado?.tipo === 'conflicto' ? 'Elegir versión' : 'Subir ahora'}</button>{/if}
    </p>
    {#each [{ titulo: 'Para seguir el torneo', url: ver, ayuda: 'Solo lectura. Puedes enviarlo a cualquiera.' }, { titulo: 'Para editar', url: editar, ayuda: 'Secreto: quien lo tenga puede cambiar todo. Guárdalo, porque no se puede recuperar.' }] as e (e.titulo)}
      <div class="pila-s">
        <label class="campo"><span>{e.titulo}</span><input class="entrada" readonly value={e.url} onfocus={x => x.currentTarget.select()} /></label>
        <p class="suave chico">{e.ayuda}</p>
        <div class="fila"><button class="boton crece" type="button" onclick={() => copiar(e.url)}>Copiar</button><button class="boton crece" type="button" onclick={() => enviar(e.url)}>Enviar</button></div>
      </div>
    {/each}
    <button class="boton peligro al-inicio" type="button" disabled={ocupado} onclick={parar}>Dejar de compartir</button>
  </div>
{/if}
