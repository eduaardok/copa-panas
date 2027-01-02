<script lang="ts">
  import type { Registro } from '../../datos/almacen';
  import { LIMITES } from '../../datos/esquema';
  import { aPlantilla, jugarDeNuevo, resumenTexto } from '../../datos/torneo';
  import { agregarTorneo, avisar, exportar, guardarPlantilla, modificar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import Compartir from '../piezas/Compartir.svelte';
  import EditorEstilo from '../piezas/EditorEstilo.svelte';
  import Escudo from '../piezas/Escudo.svelte';
  let { r }: { r: Registro } = $props();
  const t = $derived(r.torneo);
  async function copiar() {
    try { await navigator.clipboard.writeText(resumenTexto(t)); avisar('Resumen copiado'); } catch { avisar('No se pudo copiar.', 'mal'); }
  }
  function repetir() { const n = jugarDeNuevo(t); if (agregarTorneo(n)) ir(`/torneo/${n.id}`); }
</script>
<div class="lados">
  <section class="pila"><h2>Compartir</h2><Compartir {r} /></section>
  <section class="pila apariencia"><h2>Apariencia</h2>
    <div class="fila muestra"><Escudo estilo={t.estilo} nombre={t.nombre} tam={88} /><strong class="marcador entera">{t.nombre || 'Sin nombre'}</strong></div>
    <label class="campo"><span>Nombre del torneo</span><input class="entrada" maxlength={LIMITES.nombreTorneo} value={t.nombre} oninput={e => modificar(t.id, x => ({ ...x, nombre: e.currentTarget.value }))} /></label>
    <EditorEstilo estilo={t.estilo} cambiar={estilo => modificar(t.id, x => ({ ...x, estilo }))} /></section>
  <section class="pila"><h2>Más</h2>
    <div class="rejilla">
      <button class="boton" type="button" onclick={copiar}>Copiar resumen</button>
      <button class="boton" type="button" onclick={repetir}>Jugar de nuevo</button>
      <button class="boton" type="button" onclick={() => { if (guardarPlantilla(aPlantilla(t))) avisar('Plantilla guardada'); }}>Guardar como plantilla</button>
      <button class="boton" type="button" onclick={() => exportar(t)}>Exportar archivo</button>
    </div></section>
</div>
<style>
.lados { display: grid; gap: var(--e7); } .muestra strong { font-size: 2.25rem; min-width: 0; }
  @media (min-width: 1024px) { .lados { grid-template-columns: repeat(2, minmax(0,1fr)); grid-template-rows: auto 1fr; gap: var(--e7) 64px; align-items: start; } .apariencia { grid-column: 2; grid-row: 1 / span 2; } }
</style>
