<script lang="ts">
  import type { Estilo, Torneo } from '../../datos/esquema';
  import { avance, FASES, usaCuadro, usaGrupos } from '../../datos/torneo';
  import { nube } from '../estado.svelte';
  import Campeon from '../piezas/Campeon.svelte';
  import Grupos from './Grupos.svelte';
  import Llave from './Llave.svelte';
  let { idPublico, alCargar }: { idPublico: string; alCargar: (e: Estilo) => void } = $props();
  let t = $state.raw<Torneo | null>(null);
  let revision: number | undefined;
  let error = $state('');
  let vista = $state<'grupos' | 'llave' | null>(null);
  const actual = $derived(vista ?? (t && usaCuadro(t.config) && t.cruces.length ? 'llave' : 'grupos'));

  $effect(() => {
    const id = idPublico;
    let vivo = true;
    let fin = false;
    async function pedir() {
      if (fin || document.visibilityState !== 'visible') return;
      const r = await nube.leer(id, revision);
      if (!vivo) return;
      if (r.tipo === 'ok') { t = r.valor.torneo; revision = r.valor.revision; error = ''; alCargar(t.estilo); }
      else if (r.tipo === 'igual') error = '';
      else if (r.tipo === 'sin_servicio') error = t ? 'Sin conexión: puede haber resultados nuevos.' : r.motivo;
      else { error = 'Este torneo no existe o dejó de compartirse.'; fin = true; }
    }
    void pedir();
    const reloj = setInterval(pedir, 15000);
    document.addEventListener('visibilitychange', pedir);
    return () => { vivo = false; clearInterval(reloj); document.removeEventListener('visibilitychange', pedir); };
  });
</script>
{#if error}<p class="nota mal aviso" role="status">{error}</p>{/if}
{#if t}
  {const a = $derived(avance(t))}
  <div class="pila-s presentacion"><h1 class="entera">{t.nombre}</h1><p class="suave">{FASES[t.fase]}{a.total ? `, ${a.jugados} de ${a.total} partidos` : ''}. Se actualiza solo.</p></div>
  {#if actual === (usaCuadro(t.config) ? 'llave' : 'grupos')}<Campeon {t} soloLectura />{/if}
  {#if t.fase === 'preparacion'}<p class="nota">El torneo todavía no empieza. {t.jugadores.length} jugadores anotados.</p>
  {:else}
    {#if usaGrupos(t.config) && usaCuadro(t.config)}
      <div class="opciones elegir vistas" role="group" aria-label="Vista">
        {#each [['grupos', 'Partidos'], ['llave', 'Llave']] as const as [v, texto]}<label><input type="radio" name="vista" checked={actual === v} onchange={() => { vista = v; }} /><span>{texto}</span></label>{/each}
      </div>
    {/if}
    {#if usaGrupos(t.config) && actual === 'grupos'}<Grupos {t} soloLectura />{:else}<Llave {t} soloLectura />{/if}
  {/if}
{:else if !error}<p class="suave" role="status">Cargando el torneo…</p>{/if}
<style>
.aviso { margin-bottom: var(--e4); } .presentacion { margin-bottom: 40px; } .vistas { margin-bottom: 40px; }
</style>
