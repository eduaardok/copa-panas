<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { alteraClasificacion, anotarEliminacion, anotarGrupo, definirClasificados, nombreDeRonda, pideDesempate, type Desempate, type Marcador } from '../../datos/torneo';
  import { global, legsDe } from '../../motor';
  import { avisar, buscar, modificar, preguntar } from '../estado.svelte';
  import { ir } from '../ruta.svelte';
  import Dialogo from './Dialogo.svelte';
  import Icono from './Icono.svelte';
  let { t, partidoId, cerrar }: { t: Torneo; partidoId: string; cerrar: () => void } = $props();

  const deGrupo = $derived(t.partidosGrupos.find(p => p.id === partidoId));
  const deLlave = $derived(t.partidosEliminacion.find(p => p.id === partidoId));
  const partido = $derived(deGrupo ?? deLlave);
  const nombre = (id: string) => t.jugadores.find(j => j.id === id)?.nombre ?? '';

  // Valores iniciales: lo que ya estaba anotado
  // svelte-ignore state_referenced_locally
  const inicial = [...t.partidosGrupos, ...t.partidosEliminacion].find(p => p.id === partidoId);
  let gl = $state(inicial?.golesLocal?.toString() ?? '');
  let gv = $state(inicial?.golesVisitante?.toString() ?? '');
  // svelte-ignore state_referenced_locally
  const cruceInicial = t.partidosEliminacion.find(p => p.id === partidoId)?.cruceId;
  // svelte-ignore state_referenced_locally
  let avanza = $state<string | null>(cruceInicial ? legsDe(t.partidosEliminacion, cruceInicial).slice(-1)[0]?.desempateGanadorId ?? null : null);
  let error = $state('');

  const valido = (v: string) => /^\d{1,2}$/.test(v.trim());
  const m = $derived<Marcador | null>(valido(gl) && valido(gv) ? { golesLocal: Number(gl), golesVisitante: Number(gv) } : null);
  const empate = $derived(!!m && !!deLlave && pideDesempate(t, partidoId, m));
  const legs = $derived(deLlave ? legsDe(t.partidosEliminacion, deLlave.cruceId) : []);
  const otro = $derived(legs.find(l => l.id !== partidoId));

  const paso = (v: string, d: number) => String(Math.max(0, Math.min(99, (valido(v) ? Number(v) : d > 0 ? -1 : 0) + d)));

  function guardar(e: SubmitEvent) {
    e.preventDefault();
    if (!m) { error = 'Escribe los goles de los dos, de 0 a 99.'; return; }
    if (empate && !avanza) { error = 'Elige quién avanza.'; return; }
    void aplicar(m, empate && avanza ? { ganadorId: avanza, tipo: t.config.penales ? 'penales' : 'manual' } : null);
  }

  async function aplicar(marcador: Marcador, d: Desempate | null) {
    // Se calcula sobre lo último guardado: otra pestaña o dispositivo pudo cambiarlo
    const actual = buscar(t.id)?.torneo ?? t;
    const terminado = marcador.golesLocal === null ? 'Resultado borrado' : 'Resultado guardado';
    if (deGrupo) {
      let rehacer = false;
      if (alteraClasificacion(actual, partidoId, marcador)) {
        const v = await preguntar({
          titulo: 'Cambia la clasificación', mensaje: 'Este resultado cambia el orden de la tabla y la llave ya se armó.',
          opciones: [{ valor: 'mantener', texto: 'Guardar y mantener la llave', clase: 'primario' }, { valor: 'rehacer', texto: 'Guardar y rehacer la llave', clase: 'peligro' }]
        });
        if (!v) return;
        rehacer = v === 'rehacer';
      }
      const bien = modificar(t.id, x => {
        const y = anotarGrupo(x, partidoId, marcador);
        return rehacer ? definirClasificados({ ...y, clasificados: [] }) : y;
      });
      if (bien) { avisar(terminado); cerrar(); if (rehacer) ir(`/torneo/${t.id}/llave`); }
      return;
    }
    if (!actual.partidosEliminacion.some(p => p.id === partidoId)) { avisar('Ese partido ya no existe: la llave cambió.', 'mal'); cerrar(); return; }
    const { afectados, pierdeCampeon } = anotarEliminacion(actual, partidoId, marcador, d);
    if (afectados.length || pierdeCampeon) {
      const v = await preguntar({
        titulo: 'Cambia quién avanza',
        mensaje: afectados.length ? 'Se borrarán estos resultados, porque dependían de este cruce:' : 'El torneo dejará de tener campeón hasta completar la llave.',
        lista: afectados.map(p => `${nombreDeRonda(actual, p.ronda)}: ${nombre(p.localId)} ${p.golesLocal}-${p.golesVisitante} ${nombre(p.visitanteId)}`),
        opciones: [{ valor: 'si', texto: 'Guardar y rehacer', clase: 'peligro' }]
      });
      if (!v) return;
    }
    if (modificar(t.id, x => anotarEliminacion(x, partidoId, marcador, d).torneo)) { avisar(terminado); cerrar(); }
  }
  const borrar = () => aplicar({ golesLocal: null, golesVisitante: null }, null);
</script>
{#if partido}
  <Dialogo titulo={deLlave ? `${nombreDeRonda(t, deLlave.ronda)}${legs.length > 1 ? (deLlave.leg === 2 ? ', vuelta' : ', ida') : ''}` : 'Resultado'} {cerrar}>
    <form onsubmit={guardar} class="pila">
      {#if otro?.jugado}
        {const g = $derived(global([otro]))}
        <p class="suave chico">{otro.leg === 1 ? 'Ida' : 'Vuelta'}: {nombre(otro.localId)} {g.a}-{g.b} {nombre(otro.visitanteId)}</p>
      {/if}
      {#each [{ id: partido.localId, get v() { return gl; }, set v(x) { gl = x; } }, { id: partido.visitanteId, get v() { return gv; }, set v(x) { gv = x; } }] as lado, i (lado.id)}
        <div class="fila">
          <label class="crece corta nombre" for="goles-{i}">{nombre(lado.id)}</label>
          <button type="button" class="boton icono" aria-label="Un gol menos para {nombre(lado.id)}" onclick={() => { lado.v = paso(lado.v, -1); error = ''; }}><Icono nombre="menos" /></button>
          <input id="goles-{i}" class="entrada marcador" inputmode="numeric" autocomplete="off" maxlength="2" value={lado.v} data-foco={i === 0 ? '' : undefined} onfocus={e => e.currentTarget.select()} oninput={e => { lado.v = e.currentTarget.value; error = ''; }} />
          <button type="button" class="boton icono" aria-label="Un gol más para {nombre(lado.id)}" onclick={() => { lado.v = paso(lado.v, 1); error = ''; }}><Icono nombre="mas" /></button>
        </div>
      {/each}
      {#if empate}
        <fieldset>
          <legend>{legs.length > 1 ? 'Global empatado. ' : ''}{t.config.penales ? '¿Quién ganó los penales?' : '¿Quién avanza?'}</legend>
          <div class="opciones">
            {#each [partido.localId, partido.visitanteId] as id (id)}
              <label><input type="radio" name="avanza" checked={avanza === id} onchange={() => { avanza = id; error = ''; }} /><span>{nombre(id)}</span></label>
            {/each}
          </div>
        </fieldset>
      {/if}
      {#if error}<p class="nota mal" role="alert">{error}</p>{/if}
      <button class="boton primario ancho" type="submit">Guardar resultado</button>
      {#if partido.jugado}<button class="boton simple ancho" type="button" onclick={borrar}>Borrar resultado</button>{/if}
    </form>
  </Dialogo>
{/if}
<style>
  .nombre { font-weight: 700; } .marcador { width: 68px; flex: none; text-align: center; font-size: 32px; padding: 4px; }
</style>
