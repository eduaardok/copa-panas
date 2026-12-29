<script lang="ts">
  import { cambiarTema, datos, olvidarJugador } from '../estado.svelte';
  import Icono from '../piezas/Icono.svelte';
  import Opciones from '../piezas/Opciones.svelte';
</script>
<div class="pila angosto" style="gap:32px">
  <h1 class="marcador">Ajustes</h1>
  <Opciones titulo="Tema" valor={datos.ajustes.tema} cambiar={cambiarTema} opciones={[{ valor: 'sistema', texto: 'Como el dispositivo' }, { valor: 'oscuro', texto: 'Oscuro' }, { valor: 'claro', texto: 'Claro' }]} />
  <section class="pila"><h2>Jugadores guardados</h2>
    {#if datos.conocidos.length}<p class="suave chico">Solo están en este dispositivo. Toca un nombre para olvidarlo.</p>
      <div class="fichas">{#each datos.conocidos as n (n)}<button class="ficha" type="button" aria-label="Olvidar a {n}" onclick={() => olvidarJugador(n)}>{n}<Icono nombre="cerrar" tam={16} /></button>{/each}</div>
    {:else}<p class="suave">Aquí aparecerán los nombres de tus torneos para volver a usarlos.</p>{/if}</section>
  <a class="boton" href="#/privacidad">Privacidad</a>
</div>
