<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  import { alteraClasificacion, anotarEliminacion, anotarGrupo, definirClasificados, nombreDeRonda, pideDesempate, type Desempate, type Marcador } from '../../datos/torneo';
  import { global, legsDe } from '../../motor';
  import { avisar, buscar, deshacer, modificar, preguntar } from '../estado.svelte';
  import { rodar } from '../mover';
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

  // Tocar un botón con el marcador vacío pone el otro lado en 0: un 1-0 se anota con un toque
  function paso(lado: 'l' | 'v', d: number) {
    const v = lado === 'l' ? gl : gv;
    const nuevo = String(Math.max(0, Math.min(99, (valido(v) ? Number(v) : 0) + d)));
    gl = lado === 'l' ? nuevo : gl.trim() || '0';
    gv = lado === 'v' ? nuevo : gv.trim() || '0';
    error = '';
    if (nuevo !== v) rodar(document.getElementById(lado === 'l' ? 'goles-0' : 'goles-1'), d);
  }
  // Con pantalla táctil, enfocar el número abriría el teclado encima de los botones
  const tactil = matchMedia('(pointer: coarse)').matches;
  const detalle = $derived(deLlave ? `${nombreDeRonda(t, deLlave.ronda)}${legs.length > 1 ? (deLlave.leg === 2 ? ', vuelta' : ', ida') : ''}` : deGrupo ? `${t.grupos.find(g => g.id === deGrupo.grupoId)?.nombre ?? ''}, fecha ${deGrupo.jornada}` : '');
  const lectura = $derived(!m ? 'Toca + o escribe los goles' : m.golesLocal === m.golesVisitante ? 'Empate' : `Gana ${nombre(m.golesLocal! > m.golesVisitante! ? partido!.localId : partido!.visitanteId)}`);

  function guardar(e: SubmitEvent) {
    e.preventDefault();
    if (!m) { error = 'Escribe los goles de los dos, de 0 a 99.'; return; }
    if (empate && !avanza) { error = 'Elige quién avanza.'; return; }
    void aplicar(m, empate && avanza ? { ganadorId: avanza, tipo: t.config.penales ? 'penales' : 'manual' } : null);
  }

  async function aplicar(marcador: Marcador, d: Desempate | null) {
    // Se calcula sobre lo último guardado: otra pestaña o dispositivo pudo cambiarlo
    const actual = buscar(t.id)?.torneo ?? t;
    const terminar = () => {
      const hayCampeon = !actual.campeon && !!buscar(t.id)?.torneo.campeon;
      if (marcador.golesLocal === null) avisar('Resultado borrado', 'bien', { texto: 'Deshacer', hacer: deshacer(actual) });
      else if (!hayCampeon) avisar('Resultado guardado');
      cerrar();
      if (hayCampeon) scrollTo(0, 0); // el campeón ocupa la parte de arriba
    };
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
      if (bien) { terminar(); if (rehacer) ir(`/torneo/${t.id}/llave`); }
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
    if (modificar(t.id, x => anotarEliminacion(x, partidoId, marcador, d).torneo)) terminar();
  }
  const borrar = () => aplicar({ golesLocal: null, golesVisitante: null }, null);
</script>
{#if partido}
  <Dialogo titulo={partido.jugado ? 'Corregir resultado' : 'Anotar resultado'} {detalle} {cerrar}>
    <form onsubmit={guardar} class="pila">
      {#if otro?.jugado}
        {const g = $derived(global([otro]))}
        <p class="nota chico">{otro.leg === 1 ? 'Ida' : 'Vuelta'}: {nombre(otro.localId)} {g.a}, {nombre(otro.visitanteId)} {g.b}</p>
      {/if}
      <div class="lados">
        {#each [{ id: partido.localId, k: 'l' as const, v: gl }, { id: partido.visitanteId, k: 'v' as const, v: gv }] as lado, i (lado.id)}
          {const j = $derived(t.jugadores.find(x => x.id === lado.id))}
          <div class="lado">
            <label for="goles-{i}"><strong class="entera">{j?.nombre}</strong>{#if j?.equipo}<span class="entera chico suave">{j.equipo}</span>{/if}</label>
            <div class="camiseta"><div class="ventana"><input id="goles-{i}" class="marcador" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="–" value={lado.v} data-foco={i === 0 && !tactil ? '' : undefined} onfocus={e => e.currentTarget.select()} oninput={e => { if (lado.k === 'l') gl = e.currentTarget.value; else gv = e.currentTarget.value; error = ''; }} /></div></div>
            <div class="pasos">
              <button type="button" class="boton icono" aria-label="Un gol menos para {j?.nombre}" onclick={() => paso(lado.k, -1)}><Icono nombre="menos" tam={24} /></button>
              <button type="button" class="boton icono" aria-label="Un gol más para {j?.nombre}" onclick={() => paso(lado.k, 1)}><Icono nombre="mas" tam={24} /></button>
            </div>
          </div>
        {/each}
      </div>
      <p class="lectura entera" role="status">{lectura}</p>
      {#if empate}
        <fieldset>
          <legend>{legs.length > 1 ? 'Global empatado. ' : ''}{t.config.penales ? '¿Quién ganó los penales?' : '¿Quién avanza?'}</legend>
          <div class="opciones elegir">
            {#each [partido.localId, partido.visitanteId] as id (id)}
              <label><input type="radio" name="avanza" checked={avanza === id} onchange={() => { avanza = id; error = ''; }} /><span class="entera">{nombre(id)}</span></label>
            {/each}
          </div>
        </fieldset>
      {/if}
      {#if error}<p class="nota mal" role="alert">{error}</p>{/if}
      <div class="pila-s"><button class="boton primario ancho" type="submit">Guardar resultado</button>
      {#if partido.jugado}<button class="boton peligro ancho" type="button" onclick={borrar}><Icono nombre="basura" tam={20} />Borrar resultado</button>{/if}</div>
    </form>
  </Dialogo>
{/if}
<style>
.lados { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: var(--e3); } .lado { display: flex; flex-direction: column; gap: var(--e3); }
  label[for] { flex: 1; text-align: center; line-height: 1.3; } label[for] > * { display: block; } strong { font-weight: 700; font-size: 1.125rem; }
  /* Los goles van como el número de una camiseta */
  .camiseta { position: relative; isolation: isolate; } .camiseta::before { content: ''; position: absolute; z-index: -1; inset: 0 11px; background: var(--marca); border-radius: var(--radio); transform: skewX(var(--inclina)); }
  :global([data-tema='claro']) .camiseta::before { box-shadow: 0 0 0 2px var(--tinta); } .camiseta:focus-within::before { outline: 3px solid var(--foco); outline-offset: 3px; }
  .ventana { overflow: hidden; } .ventana input { display: block; width: 100%; height: 124px; padding: 0; border: 0; background: none; color: var(--tinta); text-align: center; font-size: 6rem; letter-spacing: -.04em; caret-color: var(--tinta); } .ventana input:focus-visible { outline: none; } .ventana input::placeholder { color: var(--tinta-2); opacity: 1; } .ventana input::selection { background: rgba(12,12,12,.2); color: var(--tinta); }
  .pasos { display: grid; grid-template-columns: 1fr 1fr; gap: 0; } .pasos .boton { width: auto; min-height: 56px; }
  .lectura { text-align: center; font-weight: 600; }
  @media (max-height: 480px) { .ventana input { height: 64px; font-size: 3.25rem; } .pasos .boton { min-height: 44px; } }
</style>
