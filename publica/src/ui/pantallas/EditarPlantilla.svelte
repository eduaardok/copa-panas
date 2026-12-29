<script lang="ts">
  import { LIMITES, type Plantilla } from '../../datos/esquema';
  import { avisar, guardarPlantilla } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import EditorEquipos from '../piezas/EditorEquipos.svelte';
  import EditorEstilo from '../piezas/EditorEstilo.svelte';
  import EditorReglas from '../piezas/EditorReglas.svelte';
  let { plantilla }: { plantilla: Plantilla } = $props();
  // svelte-ignore state_referenced_locally
  let p = $state.raw(plantilla);
  function guardar(e: SubmitEvent) {
    e.preventDefault();
    if (!p.nombre.trim()) { avisar('Escribe un nombre.', 'mal'); return; }
    if (guardarPlantilla({ ...p, nombre: p.nombre.trim() })) { avisar('Plantilla guardada'); ir('/plantillas'); }
  }
</script>
<form class="pila angosto" style="gap:32px" onsubmit={guardar}>
  <h1 class="marcador">Editar plantilla</h1>
  <label class="campo"><span>Nombre</span><input class="entrada" required maxlength={LIMITES.nombreTorneo} value={p.nombre} oninput={e => { p = { ...p, nombre: e.currentTarget.value }; }} /></label>
  <section class="pila"><h2>Reglas</h2><EditorReglas config={p.config} cambiar={config => { p = { ...p, config }; }} /></section>
  <section class="pila"><h2>Equipos</h2><label class="interruptor"><input type="checkbox" checked={p.conEquipos} onchange={e => { p = { ...p, conEquipos: e.currentTarget.checked }; }} />Cada jugador usa un equipo</label>
    {#if p.conEquipos}<EditorEquipos equipos={p.equipos} cambiar={equipos => { p = { ...p, equipos }; }} />{/if}</section>
  <section class="pila"><h2>Colores y logo</h2><EditorEstilo estilo={p.estilo} cambiar={estilo => { p = { ...p, estilo }; }} /></section>
  <div class="fila"><a class="boton crece" href="#/plantillas">Cancelar</a><button class="boton primario crece" type="submit">Guardar</button></div>
</form>
