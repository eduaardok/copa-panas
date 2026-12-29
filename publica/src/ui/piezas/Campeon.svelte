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
  const PAPEL = [[6, 12, 20, 's'], [86, 8, -25, 'p'], [14, 38, 50, 'p'], [91, 34, 15, 's'], [4, 66, -30, 'c'], [82, 58, 40, 'c'], [24, 7, -15, 'c'], [72, 5, 65, 's'], [94, 78, -50, 'p'], [9, 88, 10, 's']] as const;
  const COLOR = { p: 'var(--primario)', s: 'var(--secundario)', c: '#fff' };

  async function compartir() {
    const text = resumenTexto(t);
    if (navigator.share) { try { await navigator.share({ title: t.nombre, text }); } catch { /* la persona cerró el menú */ } return; }
    try { await navigator.clipboard.writeText(text); avisar('Resultado copiado'); } catch { avisar('No se pudo copiar.', 'mal'); }
  }
</script>
{#if j}
  <section class="campeon" aria-label="Campeón">
    <div class="papeles" aria-hidden="true">{#each PAPEL as [x, y, g, c], i}<i style="left:{x}%;top:{y}%;background:{COLOR[c]};--g:{g}deg;animation-delay:{i * 40}ms"></i>{/each}</div>
    <svg viewBox="0 0 200 210" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="13"><path d="M52 36H18c0 40 14 62 46 66" /><path d="M148 36h34c0 40-14 62-46 66" /></g><path d="M46 14h108v52c0 40-22 66-54 66S46 106 46 66ZM90 128h20l6 42H84ZM62 168h76v14H62zM48 186h104v18H48z" fill="currentColor" /><path d="M62 28h16v44c0 16 4 27 11 36C70 100 62 84 62 66Z" fill="var(--acento)" /></svg>
    <div class="quien"><p class="rotulo">Campeón</p><h2 class="marcador entera" style="--n:{largo}">{j.nombre}</h2>{#if j.equipo}<p>con {j.equipo}</p>{/if}</div>
    <div class="pie">
      {#if final}<p class="final"><span class="entera"><strong>{j.nombre}</strong></span><span class="medio"><span class="marcador">{final.a} : {final.b}</span><span class="chico">Final{final.doble ? ', global' : ''}{final.penales ? ', por penales' : ''}</span></span><span class="entera der">{final.rival?.nombre}</span></p>{/if}
      {#if !soloLectura}<button class="boton claro ancho" type="button" onclick={compartir}><Icono nombre="compartir" />Compartir el resultado</button>{/if}
    </div>
  </section>
{/if}
<style>
  .campeon { position: relative; overflow: hidden; margin: -24px -16px 32px; min-height: calc(100vh - 190px); min-height: calc(100svh - 190px - var(--abajo)); display: flex; flex-direction: column; align-items: center; background: var(--acento); color: var(--sobre-acento); text-align: center; }
  svg { position: relative; width: min(44vw, 176px); margin-top: auto; padding-top: 24px; animation: alzar 600ms var(--salida); }
  .quien { padding: 12px 20px 24px; margin-bottom: auto; width: 100%; position: relative; } .rotulo { font-size: var(--t-medio); font-weight: 600; }
  h2 { --ancho: 100vw; font-size: clamp(2.25rem, calc((var(--ancho) - 56px) / (var(--n) * .43)), 7.5rem); line-height: .9; margin: 8px 0; }
  .pie { position: relative; width: 100%; padding: 16px; display: grid; gap: 14px; background: #0b1220; color: #fff; }
  /* Con letra muy grande, los nombres bajan de línea en vez de partirse */
  .final { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; text-align: left; } .final > .entera { flex: 1 1 5rem; min-width: 0; } .der { text-align: right; } .medio { text-align: center; display: grid; } .medio .marcador { font-size: var(--t-marcador); }
  strong { font-weight: 600; } .chico, .der { color: #b4bfce; }
  .papeles { position: absolute; inset: 0; }
  .papeles i { position: absolute; width: 12px; height: 22px; transform: rotate(var(--g)); animation: caer 700ms var(--salida) backwards; }
  @keyframes alzar { from { transform: translateY(16px) scale(.94); opacity: 0; } }
  @keyframes caer { from { transform: translateY(-80px) rotate(calc(var(--g) - 120deg)); opacity: 0; } }
  @media (min-width: 1024px) {
    .campeon { margin: 0 0 40px; min-height: 340px; border-radius: 20px; display: grid; grid-template-columns: auto minmax(0,1fr) 380px; text-align: left; }
    svg { width: 220px; margin: 0 0 0 48px; padding: 0; } .quien { margin: 0; padding: 32px; } h2 { --ancho: calc(min(100vw, 1200px) - 704px); } .pie { align-self: stretch; align-content: center; padding: 32px; gap: 24px; }
  }
  @media (prefers-reduced-motion: reduce) { svg { animation-name: aparecer; } .papeles i { animation: none; } }
</style>
