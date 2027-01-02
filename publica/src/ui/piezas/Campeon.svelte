<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { resumenTexto } from '../../datos/torneo';
  import { global, legsDe } from '../../motor';
  import { avisar } from '../estado.svelte';
  import Icono from './Icono.svelte';
  let { t, soloLectura = false }: { t: Torneo; soloLectura?: boolean } = $props();
  const de = (id: string | null | undefined) => t.jugadores.find(x => x.id === id);
  const j = $derived(de(t.campeon));
  // La letra se ajusta a la palabra más larga para no partir el nombre
  const largo = $derived(Math.max(4, ...(j?.nombre ?? '').split(/\s+/).map(x => x.length)));
  const final = $derived.by(() => {
    const c = t.cruces[t.cruces.length - 1];
    if (!c?.visitanteId) return null;
    const legs = legsDe(t.partidosEliminacion, c.id);
    const g = global(legs);
    const local = c.localId === t.campeon;
    return { rival: de(local ? c.visitanteId : c.localId), a: local ? g.a : g.b, b: local ? g.b : g.a, penales: legs[legs.length - 1]?.desempateTipo === 'penales', doble: legs.length > 1 };
  });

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
    <div class="pie">
      {#if final}<p class="final"><span class="entera"><strong>{j.nombre}</strong></span><span class="medio"><span class="marcador"><span>{final.a}</span><span class="guion" aria-hidden="true"></span><span class="oculto-visual"> a </span><span class="dos">{final.b}</span></span><span class="chico">Final{final.doble ? ', global' : ''}{final.penales ? ', por penales' : ''}</span></span><span class="entera der">{final.rival?.nombre}</span></p>{/if}
      {#if !soloLectura}<button class="boton primario ancho" type="button" onclick={compartir}><Icono nombre="compartir" tam={20} />Compartir el resultado</button>{/if}
    </div>
  </section>
{/if}
<style>
.campeon { position: relative; overflow: hidden; margin: calc(var(--e5) * -1) calc(var(--e4) * -1) 40px; min-height: calc(100vh - 190px); min-height: calc(100svh - 190px - var(--abajo)); display: grid; grid-template-rows: minmax(200px, 1fr) auto auto; background: var(--acento); color: var(--sobre-acento); }
  /* Las franjas de la cabecera siguen hacia abajo y cruzan el póster */
  .gala { position: relative; display: grid; align-items: end; padding: var(--e5) var(--e4) 0; } .gala i { position: absolute; top: -10%; bottom: 0; right: 96px; width: 44px; background: var(--primario); transform: skewX(var(--inclina)); transform-origin: top; animation: caer var(--momento) var(--salida) backwards; } .gala i + i { right: 30px; background: var(--secundario); animation-delay: 80ms; }
  svg { position: relative; width: min(46vw, 280px); animation: alzar var(--momento) var(--salida) 120ms backwards; }
  .quien { padding: var(--e3) var(--e4) var(--e5); min-width: 0; } .quien p { font-size: var(--t-medio); font-weight: 600; margin-top: var(--e2); }
  h2 { --ancho: 100vw; font-size: clamp(2.5rem, calc((var(--ancho) - 40px) / (var(--n) * .46)), 7.5rem); line-height: .88; letter-spacing: -.035em; padding-right: .08em; animation: descubrir var(--momento) var(--salida) 200ms backwards; }
  .pie { --foco: #fff; width: 100%; padding: var(--e4) var(--e4) 20px; display: grid; gap: 14px; background: var(--tinta); color: #fff; }
  /* Con letra muy grande, los nombres bajan de línea en vez de partirse */
  .final { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; } .final > .entera { flex: 1 1 5rem; min-width: 0; } .der { text-align: right; } .medio { display: grid; justify-items: center; gap: 2px; }
  .medio .marcador { display: flex; align-items: center; gap: 10px; font-size: 3.25rem; color: var(--marca); } .dos { color: #b9b9b9; } .guion { width: 16px; height: 5px; background: #8c8c8c; transform: skewX(var(--inclina)); } .chico, .der { color: #b9b9b9; }
  @keyframes caer { from { transform: translateY(-105%) skewX(var(--inclina)); } }
  @keyframes alzar { from { transform: translateY(28px) scale(.94); opacity: 0; } }
  @keyframes descubrir { from { clip-path: polygon(0 0, 0 0, -12% 100%, -12% 100%); } to { clip-path: polygon(0 0, 112% 0, 100% 100%, -12% 100%); } }
  @media (min-width: 1024px) {
    .campeon { margin: 0 0 var(--e7); min-height: 360px; grid-template: auto / 300px minmax(0,1fr) 360px; align-items: center; }
    .gala { align-self: stretch; align-items: center; padding: var(--e5) 0 var(--e5) var(--e6); } .gala i { right: 40px; width: 52px; bottom: -10%; } .gala i + i { right: -36px; } svg { width: 210px; }
    .quien { padding: var(--e6) var(--e5) var(--e6) 72px; } h2 { --ancho: calc(min(100vw, 1200px) - 780px); } .pie { align-self: stretch; align-content: center; padding: var(--e6); gap: var(--e5); }
  }
  @media (prefers-reduced-motion: reduce) { .gala i, svg, h2 { animation: aparecer 300ms ease backwards; } }
</style>
