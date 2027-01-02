<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { caminoCampeon, resumenTexto } from '../../datos/torneo';
  import { avisar } from '../estado.svelte';
  import Icono from './Icono.svelte';
  let { t, soloLectura = false }: { t: Torneo; soloLectura?: boolean } = $props();
  const de = (id: string | null | undefined) => t.jugadores.find(x => x.id === id);
  const j = $derived(de(t.campeon));
  // La letra se ajusta a la palabra más larga para no partir el nombre
  const largo = $derived(Math.max(4, ...(j?.nombre ?? '').split(/\s+/).map(x => x.length)));
  const camino = $derived(caminoCampeon(t));

  async function compartir() {
    const text = resumenTexto(t);
    if (navigator.share) { try { await navigator.share({ title: t.nombre, text }); } catch { /* la persona cerró el menú */ } return; }
    try { await navigator.clipboard.writeText(text); avisar('Resultado copiado'); } catch { avisar('No se pudo copiar.', 'mal'); }
  }
</script>
{#if j}
  <section class="campeon" aria-label="Campeón">
    <div class="gala" aria-hidden="true"><i></i><i></i>
      <svg viewBox="0 0 200 200"><g transform="translate(17 0) skewX(-10)"><path fill-rule="evenodd" fill="currentColor" d="M50 10h100v18h38v26c0 30-18 50-45 53-6 9-14 16-25 20v27h22v20h12v18H48v-18h12v-20h22v-27c-11-4-19-11-25-20C30 104 12 84 12 54V28h38V10Zm0 38H32v8c0 13 6 23 18 28V48Zm100 0v36c12-5 18-15 18-28v-8h-18Z" /><path fill="var(--acento)" d="M66 24h13v48c0 12 3 21 9 29-14-5-22-17-22-32V24Z" /></g></svg></div>
    <div class="quien"><h2 class="entera" style="--n:{largo}">{j.nombre}</h2><p>{j.equipo ? `Campeón con ${j.equipo}` : 'Campeón del torneo'}</p></div>
    <div class="historia">
      <ol aria-label="Su camino al título">{#each camino as p, i (i)}<li style="--i:{i}"><span class="rival"><span class="chico">{p.etapa}</span><span class="entera">{p.quien}</span></span>
        {#if p.marcador}<span class="marcador dato">{p.marcador[0]}<span class="guion" aria-hidden="true"></span><span class="oculto-visual"> a </span>{p.marcador[1]}</span>{:else if p.puntos !== undefined}<span class="marcador dato">{p.puntos} pts</span>{/if}</li>{/each}</ol>
      {#if !soloLectura}<button class="boton sobre-marca ancho" type="button" onclick={compartir}><Icono nombre="compartir" tam={20} />Compartir el resultado</button>{/if}
    </div>
  </section>
{/if}
<style>
.campeon { --foco: var(--sobre-acento); position: relative; overflow: hidden; margin: calc(var(--e5) * -1) calc(var(--e4) * -1) 40px; min-height: calc(100vh - 190px); min-height: calc(100svh - 190px - var(--abajo)); display: grid; grid-template-rows: minmax(150px, 1fr) auto auto; background: var(--acento); color: var(--sobre-acento); }
  /* Las franjas de la cabecera siguen hacia abajo y cruzan el póster */
  .gala { position: relative; display: grid; align-items: end; padding: 20px var(--e4) 0; } .gala i { position: absolute; top: -10%; bottom: 0; right: 96px; width: 44px; background: var(--primario); transform: skewX(var(--inclina)); transform-origin: top; animation: caer var(--momento) var(--salida) backwards; } .gala i + i { right: 30px; background: var(--secundario); animation-delay: 80ms; }
  svg { position: relative; width: min(32vw, 200px); animation: alzar var(--momento) var(--salida) 120ms backwards; }
  .quien { padding: var(--e3) var(--e4) 20px; min-width: 0; } .quien p { font-size: var(--t-medio); font-weight: 600; margin-top: var(--e2); }
  h2 { --ancho: 100vw; font-size: clamp(2.5rem, calc((var(--ancho) - 40px) / (var(--n) * .46)), 7.5rem); line-height: .88; letter-spacing: -.035em; padding: 0 .08em .1em 0; animation: descubrir var(--momento) var(--salida) 200ms backwards; }
  /* Su camino: cada paso pesa más hasta la final */
  .historia { min-width: 0; padding: 0 var(--e4) var(--e5); display: grid; gap: var(--e4); }
  li { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--e3); padding: 10px 0; border-top: 2px solid; animation: llegar 280ms var(--salida) calc(420ms + var(--i) * 60ms) backwards; }
  .rival { display: grid; min-width: 0; font-size: 1.125rem; font-weight: 600; } .dato { flex: none; display: flex; align-items: center; gap: .16em; font-size: 2rem; }
  .guion { width: .3em; height: .1em; background: currentColor; transform: skewX(var(--inclina)); }
  li:last-child { padding-top: 14px; border-top-width: 6px; } li:last-child .rival { font-size: 1.5rem; font-weight: 800; } li:last-child .chico { font-weight: 600; } li:last-child .dato { font-size: 4.5rem; line-height: .85; }
  @keyframes caer { from { transform: translateY(-105%) skewX(var(--inclina)); } }
  @keyframes llegar { from { transform: translateX(-18px) skewX(-10deg); opacity: 0; } }
  @keyframes alzar { from { transform: translateY(28px) scale(.94); opacity: 0; } }
  @keyframes descubrir { from { clip-path: polygon(0 0, 0 0, -12% 100%, -12% 100%); } to { clip-path: polygon(0 0, 112% 0, 100% 100%, -12% 100%); } }
  @media (min-width: 1024px) {
    .campeon { margin: 0 0 var(--e7); min-height: 360px; grid-template: auto / 300px minmax(0,1fr) 400px; align-items: center; }
    .gala { align-self: stretch; align-items: center; padding: var(--e5) 0 var(--e5) var(--e6); } .gala i { right: 40px; width: 52px; bottom: -10%; } .gala i + i { right: -36px; } svg { width: 210px; }
    .quien { padding: var(--e6) var(--e5) var(--e6) 72px; } h2 { --ancho: calc(min(100vw, 1200px) - 820px); } .historia { padding: var(--e5) var(--e6) var(--e5) 0; gap: var(--e5); }
  }
  @media (prefers-reduced-motion: reduce) { .gala i, svg, h2, li { animation: aparecer 300ms ease backwards; } }
</style>
