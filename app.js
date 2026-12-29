/* ============================================================
   COPA PANAS — app.js
   UI, estado, router y persistencia. Consume motor.js
   (cálculo puro), validacion.js (datos no confiables) y
   competiciones.js (configuración por competición) — no
   contiene lógica de cálculo propia.
   Persistencia: localStorage (clave "torneo_data")
============================================================ */

'use strict';

// ── Constantes ──────────────────────────────────────────────

const CLAVE_LS = 'torneo_data';
const CLAVE_LS_JUGADORES = 'jugadores_conocidos';
const VERSION_ESQUEMA = 2;

const FASES_TEXTO = {
  setup: 'Configuración inicial',
  equipos: 'Asignación de equipos',
  grupos_config: 'Configurando grupos',
  fase_grupos: 'Fase de grupos',
  clasificados: 'Definiendo clasificados',
  eliminacion: 'Eliminación directa',
  finalizado: 'Torneo finalizado'
};

// ── Estado global ────────────────────────────────────────────

let estado = crearEstadoVacio();

// Partido en edición (modal resultado)
let partidoEditando = null;

// Grupo activo en tabs
let grupoActivo = 0;

// Ronda activa en eliminación
let rondaActiva = 0;

// ── Estructura de datos vacía ────────────────────────────────

function crearEstadoVacio() {
  return {
    version: VERSION_ESQUEMA,
    competicion: null,    // id de COMPETICIONES (ej. 'mundial'), fijo una vez creado el torneo
    configFormato: null,  // { grupos, eliminacion, penales } — inicializado desde formatoDefault
    meta: { nombre: '', logo: '', tema: 'dark' },
    jugadores: [],        // { id, nombre, equipo }
    grupos: [],           // { id, nombre, jugadoresIds: [] }
    partidos_grupos: [],  // { id, grupoId, localId, visitanteId, golesLocal, golesVisitante, jugado, vuelta }
    clasificados: [],     // [jugadorId, ...]
    cruces: [],           // { id, ronda, posicion, localId, visitanteId }
    partidos_eliminacion: [], // { id, cruceId, ronda, leg, localId, visitanteId, golesLocal, golesVisitante, ganadorId, desempateGanadorId, desempateTipo, jugado }
    campeon: null,        // jugadorId
    fase: 'setup'
  };
}

// ── Persistencia ─────────────────────────────────────────────

// true mientras haya datos guardados que no se pudieron leer: nada los pisa
// hasta que la persona decida qué hacer con ellos (FR-017).
let _datosIlegibles = false;

/** @returns {boolean} false si el cambio NO quedó guardado. */
function guardar() {
  if (_datosIlegibles) return false;
  if (!estado.competicion) return true; // sin torneo todavía no hay nada que guardar
  try {
    localStorage.setItem(CLAVE_LS, JSON.stringify(estado));
    return true;
  } catch (e) {
    mostrarToast('El cambio no se guardó: falta espacio. Exporta el torneo.', 'error');
    return false;
  }
}

function opcionesValidacion() {
  return { competiciones: Object.keys(COMPETICIONES), competicionAntigua: 'mundial', version: VERSION_ESQUEMA };
}

/** Reemplaza el torneo en memoria por uno ya validado y limpia el estado de la interfaz. */
function adoptarTorneo(torneo) {
  estado = torneo;
  if (estado.partidos_eliminacion.length > 0) {
    // Los torneos antiguos solo guardaban los cruces de la primera ronda
    estado.cruces = completarCruces(estado.cruces, estado.partidos_eliminacion);
  }
  _seleccionados = new Set();
  grupoActivo = 0;
  rondaActiva = Math.max(0, ...estado.cruces.map(c => c.ronda));
  ocultarArmadoCruces();
}

/** @returns {'vacio'|'ok'|'ilegible'} */
function cargar() {
  let raw = null;
  try {
    raw = localStorage.getItem(CLAVE_LS);
    if (!raw) return 'vacio';
    const datos = JSON.parse(raw);
    // Guardado sin competición elegida: no hay torneo que perder
    if (datos && datos.competicion === null && Array.isArray(datos.jugadores) && datos.jugadores.length === 0) return 'vacio';
    const revision = validarTorneo(datos, opcionesValidacion());
    if (!revision.ok) return 'ilegible';
    adoptarTorneo(revision.torneo);
    return 'ok';
  } catch (e) {
    return raw ? 'ilegible' : 'vacio';
  }
}

function limpiarStorage() {
  try {
    localStorage.removeItem(CLAVE_LS);
  } catch (e) { /* ignorar */ }
  _datosIlegibles = false;
  estado = crearEstadoVacio();
}

// ── Registro de jugadores conocidos (D4 — reutilizable entre torneos) ─
// Persistencia independiente de CLAVE_LS/torneo_data (ver spec 003).

function normalizarNombreJugador(nombre) {
  return (nombre || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function cargarJugadoresConocidos() {
  try {
    const raw = localStorage.getItem(CLAVE_LS_JUGADORES);
    if (!raw) return [];
    const datos = JSON.parse(raw);
    return Array.isArray(datos) ? datos : [];
  } catch (e) {
    return [];
  }
}

function guardarJugadoresConocidos(lista) {
  try {
    localStorage.setItem(CLAVE_LS_JUGADORES, JSON.stringify(lista));
  } catch (e) {
    mostrarToast('Error al guardar el registro de jugadores (localStorage lleno)', 'error');
  }
}

function actualizarRegistroJugadores(jugadoresDelRoster) {
  const registro = cargarJugadoresConocidos();
  jugadoresDelRoster.forEach(jugador => {
    const nombreNormalizado = normalizarNombreJugador(jugador.nombre);
    if (!nombreNormalizado) return;
    const existente = registro.find(j => j.nombreNormalizado === nombreNormalizado);
    const ultimoUso = new Date().toISOString();
    if (existente) {
      existente.nombre = jugador.nombre;
      existente.ultimoUso = ultimoUso;
    } else {
      registro.push({ nombreNormalizado, nombre: jugador.nombre, ultimoUso });
    }
  });
  guardarJugadoresConocidos(registro);
}

// ── Historial de equipos por jugador (spec 005) ───────────────
// Se agrega en confirmarEquipos(), NO en confirmarJugadores() — recién ahí
// estado.jugadores[i].equipo está definitivamente asignado (research.md §2).

function agregarHistorialEquipos(jugadoresDelRoster, nombreCompeticion) {
  const registro = cargarJugadoresConocidos();
  const fecha = new Date().toISOString();
  jugadoresDelRoster.forEach(jugador => {
    const nombreNormalizado = normalizarNombreJugador(jugador.nombre);
    const entrada = registro.find(j => j.nombreNormalizado === nombreNormalizado);
    if (!entrada) return; // defensivo — ya debería existir desde confirmarJugadores()
    if (!Array.isArray(entrada.historial)) entrada.historial = [];
    entrada.historial.push({ equipo: jugador.equipo, competicion: nombreCompeticion, fecha });
  });
  guardarJugadoresConocidos(registro);
}

// ── Administración del registro de jugadores (spec 005) ───────
// Modal accesible desde Config, independiente de si hay torneo activo.

function filaAdminRegistro(nombreNormalizado) {
  return Array.from(document.querySelectorAll('#lista-admin-registro .admin-registro-row'))
    .find(row => row.dataset.nombreNormalizado === nombreNormalizado) || null;
}

function formatearFechaHistorial(fechaISO) {
  try {
    return new Date(fechaISO).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch (e) {
    return '';
  }
}

function crearFilaAdminRegistro(entrada) {
  const row = document.createElement('div');
  row.className = 'admin-registro-row';
  row.dataset.nombreNormalizado = entrada.nombreNormalizado;
  row.innerHTML = `
    <div class="admin-registro-main">
      <span class="admin-registro-nombre">${escHtml(entrada.nombre)}</span>
      <div class="admin-registro-acciones">
        <button class="admin-registro-btn admin-registro-btn-historial" type="button" aria-label="Ver historial de equipos">
          <i class="fa-solid fa-chevron-down"></i>
        </button>
        <button class="admin-registro-btn admin-registro-btn-editar" type="button" aria-label="Editar nombre">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="admin-registro-btn admin-registro-btn-borrar" type="button" aria-label="Borrar jugador">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
    <div class="admin-registro-historial hidden"></div>
  `;

  row.querySelector('.admin-registro-btn-historial').addEventListener('click', () => toggleHistorialAdminRegistro(entrada.nombreNormalizado));
  row.querySelector('.admin-registro-btn-editar').addEventListener('click', () => iniciarEdicionNombreRegistro(entrada.nombreNormalizado));
  row.querySelector('.admin-registro-btn-borrar').addEventListener('click', () => borrarEntradaRegistro(entrada.nombreNormalizado));

  return row;
}

function abrirModalAdminRegistro() {
  const cont = document.getElementById('lista-admin-registro');
  cont.innerHTML = '';
  const registro = cargarJugadoresConocidos();

  if (registro.length === 0) {
    cont.innerHTML = '<p class="text-sm text-center py-4" style="color:var(--gray-text)">Todavía no hay jugadores en el registro.</p>';
  } else {
    registro.forEach(entrada => cont.appendChild(crearFilaAdminRegistro(entrada)));
  }

  document.getElementById('modal-admin-registro').classList.remove('hidden');
}

function cerrarModalAdminRegistro() {
  cerrarModalConAnimacion('modal-admin-registro');
}

// ── Edición de nombre (US1) ────────────────────────────────────

function iniciarEdicionNombreRegistro(nombreNormalizado) {
  const row = filaAdminRegistro(nombreNormalizado);
  if (!row) return;
  const registro = cargarJugadoresConocidos();
  const entrada = registro.find(j => j.nombreNormalizado === nombreNormalizado);
  if (!entrada) return;

  const main = row.querySelector('.admin-registro-main');
  main.innerHTML = `
    <div class="admin-registro-edit-wrap">
      <input type="text" class="admin-registro-input" maxlength="20" value="${escHtml(entrada.nombre)}" autocomplete="off" />
      <p class="admin-registro-edit-error hidden"></p>
    </div>
    <div class="admin-registro-acciones">
      <button class="admin-registro-btn admin-registro-btn-guardar" type="button" aria-label="Guardar nombre">
        <i class="fa-solid fa-check"></i>
      </button>
      <button class="admin-registro-btn admin-registro-btn-cancelar" type="button" aria-label="Cancelar edición">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
  `;

  const input = main.querySelector('.admin-registro-input');
  main.querySelector('.admin-registro-btn-guardar').addEventListener('click', () => guardarEdicionNombreRegistro(nombreNormalizado, input));
  main.querySelector('.admin-registro-btn-cancelar').addEventListener('click', () => cancelarEdicionNombreRegistro(nombreNormalizado));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); guardarEdicionNombreRegistro(nombreNormalizado, input); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelarEdicionNombreRegistro(nombreNormalizado); }
  });
  input.focus();
  input.select();
}

function guardarEdicionNombreRegistro(nombreNormalizado, inputEl) {
  const row = filaAdminRegistro(nombreNormalizado);
  if (!row) return;
  const errorEl = row.querySelector('.admin-registro-edit-error');
  const mostrarError = msg => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
    inputEl.classList.add('error');
  };

  const valor = inputEl.value.trim();
  if (!valor) { mostrarError('El nombre no puede estar vacío'); return; }

  const nuevoNormalizado = normalizarNombreJugador(valor);
  const registro = cargarJugadoresConocidos();
  const colision = registro.find(j => j.nombreNormalizado === nuevoNormalizado && j.nombreNormalizado !== nombreNormalizado);
  if (colision) { mostrarError(`Ya existe un jugador registrado como "${colision.nombre}"`); return; }

  const entrada = registro.find(j => j.nombreNormalizado === nombreNormalizado);
  if (!entrada) { cerrarModalAdminRegistro(); return; }

  entrada.nombre = valor;
  entrada.nombreNormalizado = nuevoNormalizado;
  guardarJugadoresConocidos(registro);
  row.replaceWith(crearFilaAdminRegistro(entrada));
  mostrarToast('Nombre actualizado', 'success');
}

function cancelarEdicionNombreRegistro(nombreNormalizado) {
  const row = filaAdminRegistro(nombreNormalizado);
  const registro = cargarJugadoresConocidos();
  const entrada = registro.find(j => j.nombreNormalizado === nombreNormalizado);
  if (!row || !entrada) { abrirModalAdminRegistro(); return; }
  row.replaceWith(crearFilaAdminRegistro(entrada));
}

// ── Borrado de entrada (US2) ───────────────────────────────────

function borrarEntradaRegistro(nombreNormalizado) {
  const registro = cargarJugadoresConocidos();
  const entrada = registro.find(j => j.nombreNormalizado === nombreNormalizado);
  const nombre = entrada ? entrada.nombre : 'este jugador';

  mostrarConfirm(
    '¿BORRAR JUGADOR?',
    `Se eliminará "${nombre}" del registro. Esta acción no se puede deshacer.`,
    () => {
      const actualizado = cargarJugadoresConocidos().filter(j => j.nombreNormalizado !== nombreNormalizado);
      guardarJugadoresConocidos(actualizado);
      abrirModalAdminRegistro();
      mostrarToast('Jugador eliminado del registro', 'success');
    }
  );
}

// ── Ver historial de equipos (US3) ──────────────────────────────

function toggleHistorialAdminRegistro(nombreNormalizado) {
  const row = filaAdminRegistro(nombreNormalizado);
  if (!row) return;
  const detalle = row.querySelector('.admin-registro-historial');
  const btn = row.querySelector('.admin-registro-btn-historial');
  const abierto = !detalle.classList.contains('hidden');

  if (abierto) {
    detalle.classList.add('hidden');
    btn?.classList.remove('expanded');
    return;
  }

  const registro = cargarJugadoresConocidos();
  const entrada = registro.find(j => j.nombreNormalizado === nombreNormalizado);
  const historial = (entrada && entrada.historial) || [];
  const ordenado = [...historial].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  if (ordenado.length === 0) {
    detalle.innerHTML = '<p class="admin-registro-historial-vacio">Todavía no jugó ningún torneo con historial registrado.</p>';
  } else {
    detalle.innerHTML = ordenado.map(h => `
      <div class="admin-registro-historial-item">
        <span class="admin-registro-historial-equipo"><i class="fa-solid fa-shield-halved mr-1"></i>${escHtml(h.equipo)}</span>
        <span class="admin-registro-historial-competicion">${escHtml(h.competicion)}</span>
        <span class="admin-registro-historial-fecha">${formatearFechaHistorial(h.fecha)}</span>
      </div>
    `).join('');
  }

  detalle.classList.remove('hidden');
  btn?.classList.add('expanded');
}

// ── Toast ────────────────────────────────────────────────────

let _toastTimer = null;
let _toastLeaveTimer = null;
function mostrarToast(msg, tipo = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  clearTimeout(_toastTimer);
  clearTimeout(_toastLeaveTimer);
  el.className = `toast ${tipo}`;
  _toastLeaveTimer = setTimeout(() => { el.classList.add('leaving'); }, 2820);
  _toastTimer = setTimeout(() => { el.className = 'toast hidden'; }, 3000);
}

/** Confirma una acción solo si quedó guardada; si no, se mantiene el aviso de guardar(). */
function avisarSiGuardado(guardado, msg) {
  if (guardado) mostrarToast(msg, 'success');
}

// ── Tema ─────────────────────────────────────────────────────

function aplicarTema(tema) {
  document.documentElement.setAttribute('data-theme', tema);
  const icon = document.querySelector('#btn-theme-toggle i');
  if (icon) {
    icon.className = tema === 'dark' ? 'fa-solid fa-moon text-gold' : 'fa-solid fa-sun text-gold';
  }
  const toggle = document.getElementById('btn-theme-config');
  if (toggle) toggle.setAttribute('aria-checked', tema === 'dark' ? 'true' : 'false');
}

function toggleTema() {
  estado.meta.tema = estado.meta.tema === 'dark' ? 'light' : 'dark';
  aplicarTema(estado.meta.tema);
  guardar();
}

// ── Navegación / Router ──────────────────────────────────────

function mostrarPantalla(nombre) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`screen-${nombre}`);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Nav tabs
  const nav = document.getElementById('bottom-nav');
  const header = document.getElementById('app-header');
  const screensConNav = ['dashboard', 'fase-grupos', 'eliminacion', 'config', 'clasificados'];
  // El header (con el toggle de tema) se muestra ya desde la selección de competición, aunque la
  // barra inferior recién tenga sentido una vez que hay datos de torneo que navegar.
  const screensConHeader = [...screensConNav, 'competicion', 'setup', 'equipos', 'grupos-config'];
  if (screensConNav.includes(nombre)) {
    nav.classList.remove('hidden');
    actualizarNavTab(nombre === 'fase-grupos' ? 'fase-grupos' :
                     nombre === 'eliminacion' ? 'eliminacion' :
                     nombre === 'config' ? 'config' : 'dashboard');
  } else {
    nav.classList.add('hidden');
  }
  if (screensConHeader.includes(nombre)) {
    header.classList.remove('hidden');
    header.setAttribute('data-header-variant', nombre === 'competicion' ? 'minimo' : 'completo');
  } else {
    header.classList.add('hidden');
  }

  actualizarHeader();
}

function actualizarNavTab(tab) {
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
}

function actualizarHeader() {
  const titulo = document.getElementById('header-title');
  const fase = document.getElementById('header-phase');
  const logoWrap = document.getElementById('header-logo-wrap');
  const logoImg = document.getElementById('header-logo');

  if (titulo) titulo.textContent = estado.meta.nombre || (estado.competicion ? COMPETICIONES[estado.competicion].textos.tituloTorneoDefault : 'COPA PANAS');
  if (fase) fase.textContent = FASES_TEXTO[estado.fase] || '';

  if (logoImg && estado.meta.logo) {
    logoImg.src = estado.meta.logo;
    logoWrap.classList.remove('hidden');
  } else if (logoWrap) {
    logoWrap.classList.add('hidden');
  }

  // Config screen info
  const configNombre = document.getElementById('config-torneo-nombre');
  const configFase = document.getElementById('config-torneo-fase');
  if (configNombre) configNombre.textContent = estado.meta.nombre || '(sin nombre)';
  if (configFase) configFase.textContent = FASES_TEXTO[estado.fase] || '';
}

function irAFaseCorrecta() {
  // Con torneo activo, la pantalla de selección de competición nunca es
  // alcanzable (D1/FR-002) — este switch solo se invoca con un torneo cargado.
  // Cada pantalla se vuelve a dibujar con lo ya confirmado (spec 008, FR-020).
  switch (estado.fase) {
    case 'equipos':       inicializarEquipos(); mostrarPantalla('equipos'); break;
    case 'grupos_config': inicializarGruposConfig(); mostrarPantalla('grupos-config'); break;
    case 'clasificados':  mostrarPantalla('clasificados'); renderizarClasificados(); break;
    case 'fase_grupos':
    case 'eliminacion':
    case 'finalizado':    mostrarPantalla('dashboard'); renderizarDashboard(); break;
    default:              mostrarPantalla('setup'); inicializarSetup(); break;
  }
  avisarCuadroIncoherente();
}

/**
 * Torneos jugados con versiones anteriores pueden haber perdido a un jugador o
 * tener un campeón que no corresponde. Se avisa una vez y no se toca nada solo.
 */
function avisarCuadroIncoherente() {
  if (!['eliminacion', 'finalizado'].includes(estado.fase) || estado.meta.avisoCuadro) return;
  if (!cuadroIncoherente(estado.cruces, estado.partidos_eliminacion, estado.campeon, estado.configFormato)) return;
  const marcarAvisado = () => { estado.meta.avisoCuadro = true; guardar(); };
  mostrarOpciones({
    titulo: 'REVISA LA ELIMINACIÓN',
    mensaje: 'Una versión anterior de la app dejó cruces que no coinciden con los resultados. Puedes dejar el torneo como está o volver a definir los clasificados, lo que borra la eliminación.',
    opciones: [{ texto: 'Volver a definir clasificados', clase: 'btn-danger', accion: () => { marcarAvisado(); volverADefinirClasificados(); } }],
    cancelar: 'Dejar como está',
    alCancelar: marcarAvisado
  });
}

// ── PANTALLA -1 — SELECCIÓN DE COMPETICIÓN (D1/FR-001) ───────

function inicializarSeleccionCompeticion() {
  const container = document.getElementById('lista-competiciones');
  if (!container) return;
  container.innerHTML = '';
  Object.values(COMPETICIONES).forEach(comp => {
    const acento = comp.paletaCSS['--gold'] ?? FALLBACK_PALETA['--gold'];
    const btn = document.createElement('button');
    btn.className = 'competicion-card';
    btn.dataset.competicionId = comp.id;
    btn.style.setProperty('--card-accent', acento);
    btn.innerHTML = `
      <i class="fa-solid fa-trophy text-3xl mb-2" style="color: var(--card-accent)"></i>
      <span class="font-bebas tracking-wider text-center leading-tight" style="font-size: clamp(15px, 5vw, 24px);">${escHtml(comp.nombre)}</span>
    `;
    btn.addEventListener('click', () => elegirCompeticion(comp.id));
    container.appendChild(btn);
  });
}

function elegirCompeticion(competicionId) {
  const comp = COMPETICIONES[competicionId];
  if (!comp) return;
  const { tema } = estado.meta;
  estado = crearEstadoVacio();
  estado.meta.tema = tema;
  estado.competicion = competicionId;
  estado.configFormato = { ...comp.formatoDefault };
  aplicarPaletaCompeticion(competicionId);
  guardar();
  mostrarPantalla('setup');
  inicializarSetup();
}

// ── Cierre animado de modal (contracts/animation-motion-contract.md) ──
// Aplica a cualquier .modal-overlay > .modal-box: agrega .closing para
// disparar la salida simétrica (fadeOut/slideDown) y recién después de
// esos 180ms aplica .hidden — evita el salto instantáneo que tenían
// antes todos los cierres de modal.
const _cierresModal = {};

function cerrarModalConAnimacion(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay || overlay.classList.contains('hidden')) return;
  const box = overlay.querySelector('.modal-box');
  overlay.classList.add('closing');
  if (box) box.classList.add('closing');
  clearTimeout(_cierresModal[overlayId]);
  _cierresModal[overlayId] = setTimeout(() => {
    overlay.classList.add('hidden');
    overlay.classList.remove('closing');
    if (box) box.classList.remove('closing');
  }, 180);
}

/** Muestra un modal aunque todavía se esté cerrando. */
function abrirModal(overlayId) {
  const overlay = document.getElementById(overlayId);
  clearTimeout(_cierresModal[overlayId]);
  overlay.classList.remove('hidden', 'closing');
  overlay.querySelector('.modal-box')?.classList.remove('closing');
}

// ── Modal de opciones (spec 008) ──────────────────────────────
// Para decisiones que afectan datos: explica, lista lo afectado y ofrece una o
// más acciones. Escape, el fondo y el botón de cancelar no cambian nada.
let _opcionesActivas = null;

/**
 * @param {{titulo:string, mensaje:string, lista?:string[], cancelar?:string|null, alCancelar?:Function,
 *   opciones:{texto:string, clase:string, accion:Function, mantenerAbierto?:boolean}[]}} config
 *   `cancelar: null` obliga a elegir una de las opciones.
 */
function mostrarOpciones(config) {
  const { titulo, mensaje, lista = [], opciones, cancelar = 'Cancelar', alCancelar } = config;
  const focoPrevio = _opcionesActivas ? _opcionesActivas.focoPrevio : document.activeElement;
  _opcionesActivas = { cancelable: cancelar !== null, alCancelar, focoPrevio };

  document.getElementById('modal-opciones-titulo').textContent = titulo;
  document.getElementById('modal-opciones-msg').textContent = mensaje;
  const ul = document.getElementById('modal-opciones-lista');
  ul.innerHTML = lista.map(t => `<li>${escHtml(t)}</li>`).join('');
  ul.classList.toggle('hidden', lista.length === 0);

  const acciones = document.getElementById('modal-opciones-acciones');
  acciones.innerHTML = '';
  const agregar = (texto, clase, alPulsar) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `${clase} w-full`;
    btn.textContent = texto;
    btn.addEventListener('click', alPulsar);
    acciones.appendChild(btn);
  };
  opciones.forEach(o => agregar(o.texto, o.clase, () => {
    if (!o.mantenerAbierto) cerrarOpciones();
    o.accion();
  }));
  if (cancelar !== null) agregar(cancelar, 'btn-secondary', cancelarOpciones);

  document.getElementById('toast').className = 'toast hidden'; // un aviso previo taparía los botones
  abrirModal('modal-opciones');
  acciones.lastElementChild.focus();
}

function cerrarOpciones() {
  const activas = _opcionesActivas;
  _opcionesActivas = null;
  cerrarModalConAnimacion('modal-opciones');
  if (activas?.focoPrevio?.isConnected) activas.focoPrevio.focus();
}

function cancelarOpciones() {
  if (!_opcionesActivas?.cancelable) return;
  const { alCancelar } = _opcionesActivas;
  cerrarOpciones();
  alCancelar?.();
}

/** Escape cancela y Tab no sale del diálogo. */
function tecladoOpciones(e) {
  if (!_opcionesActivas) return;
  if (e.key === 'Escape') { e.preventDefault(); cancelarOpciones(); return; }
  if (e.key !== 'Tab') return;
  const botones = [...document.querySelectorAll('#modal-opciones-acciones button')];
  const i = botones.indexOf(document.activeElement);
  e.preventDefault();
  botones[(i + (e.shiftKey ? botones.length - 1 : 1) + botones.length) % botones.length]?.focus();
}

// ── Modal genérico de confirmación ───────────────────────────

let _confirmCallback = null;
function mostrarConfirm(titulo, msg, callback) {
  document.getElementById('modal-confirm-title').textContent = titulo;
  document.getElementById('modal-confirm-msg').textContent = msg;
  _confirmCallback = callback;
  document.getElementById('modal-confirm').classList.remove('hidden');
}

// ── Modal de reinicio (spec 006) ──────────────────────────────
// Modal propio, no mostrarConfirm(): necesita una tercera acción (exportar)
// que no cierra el modal, algo que el helper genérico de 2 botones no admite.
function abrirModalReiniciar() {
  document.getElementById('modal-reiniciar').classList.remove('hidden');
}

function cerrarModalReiniciar() {
  cerrarModalConAnimacion('modal-reiniciar');
}

// ── Utilidades ───────────────────────────────────────────────

// FR-011: con movimiento reducido, los intervalos de las animaciones de
// sorteo casi no esperan entre pasos (el feedback — qué le tocó a cada
// jugador — se sigue viendo, solo sin el efecto de revelado progresivo).
function movimientoReducido() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function mezclar(arr) {
  // Fisher-Yates
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function jugadorPorId(id) {
  return estado.jugadores.find(j => j.id === id) || null;
}

function grupoPorId(id) {
  return estado.grupos.find(g => g.id === id) || null;
}

// ── PANTALLA 0 — SETUP ───────────────────────────────────────

// Sin fricción (spec 006, D-NAV-1): sin modal ni oferta de exportar, ya que en
// este punto el estado solo tiene competición + configFormato por default. El
// reload es necesario porque aplicarPaletaCompeticion() nunca revierte las
// variables CSS que aplicó (competiciones.js) — solo así screen-competicion
// queda sin la paleta "pegada" de la competición abandonada.
function volverASeleccionCompeticion() {
  limpiarStorage();
  location.reload();
}

let _numJugadores = 4;

// Nombres escritos en esta sesión, aunque la fila ya no esté visible (FR-019)
let _borradorNombres = [];

function recordarNombresEscritos() {
  document.querySelectorAll('#lista-jugadores .jugador-input').forEach((inp, i) => { _borradorNombres[i] = inp.value; });
}

function cambiarNumJugadores(delta) {
  const nuevo = _numJugadores + delta;
  if (nuevo < 4 || nuevo > 32) return;
  recordarNombresEscritos();
  _numJugadores = nuevo;
  document.getElementById('input-num-jugadores').value = nuevo;
  renderizarListaJugadores();
}

function inicializarSetup() {
  _numJugadores = Math.max(4, estado.jugadores.length || 4);
  _borradorNombres = estado.jugadores.map(j => j.nombre);
  document.getElementById('input-num-jugadores').value = _numJugadores;
  document.getElementById('input-torneo-nombre').value = estado.meta.nombre || '';

  if (estado.meta.logo) {
    mostrarPreviewLogo(estado.meta.logo);
  }

  seleccionarFormatoUI('grupos', estado.configFormato.grupos);
  seleccionarFormatoUI('elim', estado.configFormato.eliminacion);
  seleccionarFormatoUI('final', estado.configFormato.final || 'heredar');
  document.getElementById('btn-formato-penales').setAttribute('aria-checked', estado.configFormato.penales ? 'true' : 'false');

  renderizarListaJugadores();
  actualizarVisibilidadImportarJugadores();
}

function seleccionarFormatoUI(prefijo, valor) {
  const idSufijo = valor === 'ida_vuelta' ? 'ida-vuelta' : (valor === 'heredar' ? 'heredar' : 'unico');
  ['unico', 'ida-vuelta', 'heredar'].forEach(v => {
    document.getElementById(`btn-formato-${prefijo}-${v}`)?.classList.toggle('active', v === idSufijo);
  });
}

function crearFilaJugador(index, nombreInicial) {
  const container = document.getElementById('lista-jugadores');
  const row = document.createElement('div');
  row.className = 'jugador-row';
  row.dataset.index = index;
  row.innerHTML = `
    <div class="jugador-num">#${index + 1}</div>
    <div class="jugador-input-wrap flex-1">
      <input
        type="text"
        class="jugador-input w-full"
        placeholder="Nombre del jugador"
        maxlength="20"
        autocomplete="off"
        data-index="${index}"
        value="${nombreInicial ? escHtml(nombreInicial) : ''}"
      />
      <p class="jugador-error">Nombre vacío o duplicado</p>
    </div>
  `;
  const inp = row.querySelector('.jugador-input');
  inp.addEventListener('input', validarJugadores);
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const siguiente = container.querySelector(`[data-index="${parseInt(inp.dataset.index) + 1}"]`);
      if (siguiente) siguiente.focus();
      else document.getElementById('btn-confirmar-jugadores').focus();
    }
  });
  return row;
}

function renderizarListaJugadores() {
  const container = document.getElementById('lista-jugadores');
  container.innerHTML = '';

  for (let i = 0; i < _numJugadores; i++) {
    container.appendChild(crearFilaJugador(i, _borradorNombres[i] || ''));
  }

  validarJugadores();
}

function validarJugadores() {
  const inputs = document.querySelectorAll('#lista-jugadores .jugador-input');
  let valido = true;

  // Primera pasada: contar ocurrencias de cada nombre normalizado (solo no vacíos), para poder
  // marcar TODAS las instancias de un duplicado y no solo la que aparece después.
  const conteoNombres = new Map();
  inputs.forEach(inp => {
    const val = inp.value.trim();
    if (!val) return;
    const normalizado = normalizarNombreJugador(inp.value);
    conteoNombres.set(normalizado, (conteoNombres.get(normalizado) || 0) + 1);
  });

  // Segunda pasada: marcar vacíos y duplicados.
  inputs.forEach(inp => {
    const val = inp.value.trim();
    const normalizado = normalizarNombreJugador(inp.value);
    inp.classList.remove('error');
    if (!val) {
      inp.classList.add('error');
      valido = false;
    } else if (conteoNombres.get(normalizado) > 1) {
      inp.classList.add('error');
      valido = false;
    }
  });

  document.getElementById('btn-confirmar-jugadores').disabled = !valido;
  return valido;
}

function mostrarPreviewLogo(src) {
  const img = document.getElementById('logo-preview-img');
  const wrap = document.getElementById('logo-preview-wrap');
  const btnRemove = document.getElementById('btn-remove-logo');
  img.src = src;
  img.classList.remove('hidden');
  wrap.classList.add('hidden');
  btnRemove.classList.remove('hidden');
}

function quitarLogo() {
  const img = document.getElementById('logo-preview-img');
  const wrap = document.getElementById('logo-preview-wrap');
  const btnRemove = document.getElementById('btn-remove-logo');
  img.src = '';
  img.classList.add('hidden');
  wrap.classList.remove('hidden');
  btnRemove.classList.add('hidden');
  estado.meta.logo = '';
  guardar();
}

function confirmarJugadores() {
  if (!validarJugadores()) return;

  const nombre = document.getElementById('input-torneo-nombre').value.trim();
  if (!nombre) {
    document.getElementById('input-torneo-nombre').classList.add('error');
    mostrarToast('Ingresa un nombre para el torneo', 'error');
    return;
  }

  document.getElementById('input-torneo-nombre').classList.remove('error');
  estado.meta.nombre = nombre;

  const inputs = document.querySelectorAll('#lista-jugadores .jugador-input');
  estado.jugadores = Array.from(inputs).map((inp, i) => ({
    id: estado.jugadores[i]?.id || nuevoId(),
    nombre: inp.value.trim(),
    equipo: estado.jugadores[i]?.equipo || ''
  }));

  // FR-004/D3: el formato queda fijo para este torneo recién en este punto
  let formatoFinal = 'heredar';
  if (document.getElementById('btn-formato-final-unico').classList.contains('active')) formatoFinal = 'unico';
  else if (document.getElementById('btn-formato-final-ida-vuelta').classList.contains('active')) formatoFinal = 'ida_vuelta';

  estado.configFormato = {
    grupos: document.getElementById('btn-formato-grupos-ida-vuelta').classList.contains('active') ? 'ida_vuelta' : 'unico',
    eliminacion: document.getElementById('btn-formato-elim-ida-vuelta').classList.contains('active') ? 'ida_vuelta' : 'unico',
    final: formatoFinal,
    penales: document.getElementById('btn-formato-penales').getAttribute('aria-checked') === 'true'
  };

  estado.fase = 'equipos';
  guardar();
  actualizarRegistroJugadores(estado.jugadores);
  inicializarEquipos();
  mostrarPantalla('equipos');
}

// ── Importar jugadores desde el registro (D4) ─────────────────

let _seleccionadosImport = new Set();

function actualizarVisibilidadImportarJugadores() {
  const btn = document.getElementById('btn-importar-jugadores');
  if (btn) btn.classList.toggle('hidden', cargarJugadoresConocidos().length === 0);
}

function abrirModalImportarJugadores() {
  const registro = cargarJugadoresConocidos();
  const nombresEnRoster = new Set(
    Array.from(document.querySelectorAll('#lista-jugadores .jugador-input'))
      .map(inp => normalizarNombreJugador(inp.value))
      .filter(Boolean)
  );
  const disponibles = registro.filter(j => !nombresEnRoster.has(j.nombreNormalizado));

  _seleccionadosImport = new Set();
  const cont = document.getElementById('lista-importar-jugadores');
  cont.innerHTML = '';

  if (disponibles.length === 0) {
    cont.innerHTML = '<p class="text-sm text-center py-4" style="color:var(--gray-text)">No hay jugadores nuevos para importar.</p>';
  } else {
    disponibles.forEach(j => {
      const row = document.createElement('div');
      row.className = 'clasificado-row';
      row.dataset.nombreNormalizado = j.nombreNormalizado;
      row.innerHTML = `
        <div class="cl-check"><i class="fa-solid fa-check"></i></div>
        <div class="cl-info"><div class="cl-nombre">${escHtml(j.nombre)}</div></div>
      `;
      row.addEventListener('click', () => toggleImportJugador(j.nombreNormalizado, row));
      cont.appendChild(row);
    });
  }

  document.getElementById('modal-importar-jugadores').classList.remove('hidden');
}

function toggleImportJugador(nombreNormalizado, row) {
  if (_seleccionadosImport.has(nombreNormalizado)) {
    _seleccionadosImport.delete(nombreNormalizado);
  } else {
    _seleccionadosImport.add(nombreNormalizado);
  }
  row.classList.toggle('selected', _seleccionadosImport.has(nombreNormalizado));
}

function cerrarModalImportarJugadores() {
  cerrarModalConAnimacion('modal-importar-jugadores');
}

function importarJugadoresSeleccionados() {
  if (_seleccionadosImport.size === 0) {
    cerrarModalImportarJugadores();
    return;
  }

  const registro = cargarJugadoresConocidos();
  const nombres = registro
    .filter(j => _seleccionadosImport.has(j.nombreNormalizado))
    .map(j => j.nombre);

  const vacios = Array.from(document.querySelectorAll('#lista-jugadores .jugador-input'))
    .filter(inp => !inp.value.trim());

  let colocados = 0;
  const restantes = [];
  nombres.forEach((nombre, i) => {
    if (i < vacios.length) {
      vacios[i].value = nombre;
      colocados++;
    } else {
      restantes.push(nombre);
    }
  });

  const sinCupo = [];
  const container = document.getElementById('lista-jugadores');
  restantes.forEach(nombre => {
    if (_numJugadores < 32) {
      const fila = crearFilaJugador(_numJugadores, nombre);
      container.appendChild(fila);
      _numJugadores++;
      document.getElementById('input-num-jugadores').value = _numJugadores;
      colocados++;
    } else {
      sinCupo.push(nombre);
    }
  });

  cerrarModalImportarJugadores();
  validarJugadores();

  if (sinCupo.length > 0) {
    mostrarToast(`Sin cupo para: ${sinCupo.join(', ')} (máximo 32 jugadores)`, 'error');
  } else if (colocados > 0) {
    mostrarToast(`${colocados} jugador(es) importado(s) del registro`, 'success');
  }
}

// ── PANTALLA 0b — ASIGNAR EQUIPOS ────────────────────────────

let _modoEquipos = 'aleatorio';
let _equiposExtra = [];

/** Equipos elegibles: los de la competición, los agregados y los ya asignados. */
function equiposDisponibles() {
  const asignados = estado.jugadores.map(j => j.equipo).filter(Boolean);
  return [...new Set([...COMPETICIONES[estado.competicion].poolEquipos, ..._equiposExtra, ...asignados])];
}

function inicializarEquipos() {
  _equiposExtra = [];
  _equiposTempSorteados = null;
  _modoEquipos = 'aleatorio';
  // No limpiar equipos ya sorteados si volvemos atrás con datos
  document.getElementById('btn-modo-aleatorio').classList.add('active');
  document.getElementById('btn-modo-manual').classList.remove('active');
  const subtitulo = document.getElementById('equipos-subtitulo');
  if (subtitulo) subtitulo.textContent = textoCompeticion(estado.competicion, 'textoAsignarEquipos');
  renderizarAsignacionEquipos();
}

function renderizarAsignacionEquipos() {
  const container = document.getElementById('lista-asignacion-equipos');
  container.innerHTML = '';
  const todosEquipos = equiposDisponibles();
  const necesitaExtra = estado.jugadores.length > todosEquipos.length;

  document.getElementById('equipos-extra-section').classList.toggle('hidden', !necesitaExtra);
  document.getElementById('sortear-equipos-wrap').classList.toggle('hidden', _modoEquipos !== 'aleatorio');

  if (_modoEquipos === 'aleatorio') {
    // Mostrar badges con equipo ya sorteado (si existe) o "Pendiente"
    estado.jugadores.forEach(j => {
      const tieneSorteo = !!j.equipo;
      const row = document.createElement('div');
      row.className = `asignacion-row ${tieneSorteo ? 'has-team' : ''}`;
      row.innerHTML = `
        <span class="jugador-label">${escHtml(j.nombre)}</span>
        <span class="equipo-assigned-badge ${tieneSorteo ? 'sorteado' : ''}">
          ${tieneSorteo
            ? `<i class="fa-solid fa-shield-halved mr-1"></i>${escHtml(j.equipo)}`
            : `<i class="fa-solid fa-question mr-1"></i>Sin sortear`}
        </span>
      `;
      container.appendChild(row);
    });
  } else {
    // Select por jugador
    estado.jugadores.forEach(j => {
      const row = document.createElement('div');
      row.className = 'asignacion-row';
      const options = todosEquipos.map(eq =>
        `<option value="${escHtml(eq)}" ${j.equipo === eq ? 'selected' : ''}>${escHtml(eq)}</option>`
      ).join('');
      row.innerHTML = `
        <span class="jugador-label">${escHtml(j.nombre)}</span>
        <select class="equipo-select" data-jugador-id="${escHtml(j.id)}">
          <option value="">— Elegir —</option>
          ${options}
        </select>
      `;
      container.appendChild(row);
    });
  }
}

// Almacena temporalmente el resultado del sorteo antes de confirmar
let _equiposTempSorteados = null;

// Un solo revelado a la vez: abrir o cancelar un sorteo detiene el anterior (FR-022)
let _intervaloSorteo = null;

function detenerSorteo() {
  clearInterval(_intervaloSorteo);
  _intervaloSorteo = null;
  document.querySelectorAll('.sorteo-bombo').forEach(b => b.classList.remove('spinning'));
}

function mostrarAnimacionSorteoEquipos() {
  const todosEquipos = equiposDisponibles();
  const equiposMezclados = mezclar(todosEquipos).slice(0, estado.jugadores.length);
  _equiposTempSorteados = equiposMezclados;

  const modal = document.getElementById('modal-sorteo-equipos');
  const bombo = document.getElementById('sorteo-eq-bombo');
  const msg = document.getElementById('sorteo-eq-msg');
  const sub = document.getElementById('sorteo-eq-sub');
  const resultado = document.getElementById('sorteo-eq-resultado');
  const btnConfirmar = document.getElementById('btn-sorteo-eq-confirmar');
  const btnRepetir = document.getElementById('btn-sorteo-eq-repetir');

  resultado.innerHTML = '';
  btnConfirmar.classList.add('hidden');
  btnRepetir.classList.add('hidden');
  detenerSorteo();
  abrirModal(modal.id);
  bombo.classList.add('spinning');
  msg.textContent = textoCompeticion(estado.competicion, 'tituloSorteoEquipos');
  sub.textContent = textoCompeticion(estado.competicion, 'subtituloSorteoEquipos');

  let i = 0;
  _intervaloSorteo = setInterval(() => {
    if (i >= estado.jugadores.length) {
      detenerSorteo();
      msg.textContent = 'SORTEO COMPLETADO';
      sub.textContent = `${estado.jugadores.length} equipos asignados`;
      btnConfirmar.classList.remove('hidden');
      btnRepetir.classList.remove('hidden');

      // Repetir sorteo
      btnRepetir.onclick = mostrarAnimacionSorteoEquipos;
      return;
    }

    const j = estado.jugadores[i];
    const equipo = equiposMezclados[i] || `Equipo ${i + 1}`;
    const item = document.createElement('div');
    item.className = 'sorteo-jugador-item';
    item.innerHTML = `
      <div>
        <div class="font-semibold text-sm">${escHtml(j.nombre)}</div>
      </div>
      <span class="sorteo-equipo-badge"><i class="fa-solid fa-shield-halved mr-1"></i>${escHtml(equipo)}</span>
    `;
    resultado.appendChild(item);
    resultado.scrollTop = resultado.scrollHeight;
    i++;
  }, movimientoReducido() ? 0 : 180);
}

function confirmarEquipos() {
  if (_modoEquipos === 'aleatorio') {
    // Verificar que se realizó el sorteo
    const yaOrdenados = estado.jugadores.every(j => j.equipo);
    if (!yaOrdenados) {
      mostrarToast('Primero sortea los equipos con el botón rojo', 'error');
      return;
    }
  } else {
    const selects = document.querySelectorAll('.equipo-select');
    let ok = true;
    selects.forEach(sel => {
      if (!sel.value) { sel.style.borderColor = 'var(--red)'; ok = false; }
      else sel.style.borderColor = '';
    });
    if (!ok) { mostrarToast('Asigna un equipo a cada jugador', 'error'); return; }

    selects.forEach(sel => {
      const j = estado.jugadores.find(jug => jug.id === sel.dataset.jugadorId);
      if (j) j.equipo = sel.value;
    });
  }

  estado.fase = 'grupos_config';
  guardar();
  agregarHistorialEquipos(estado.jugadores, COMPETICIONES[estado.competicion].nombre);
  inicializarGruposConfig();
  mostrarPantalla('grupos-config');
}

// ── PANTALLA 1 — CONFIGURACIÓN DE GRUPOS ─────────────────────

let _numGrupos = 2;
let _modoSorteo = 'sorteo';

function inicializarGruposConfig() {
  const total = estado.jugadores.length;
  _numGrupos = sugerirGrupos(total);
  document.getElementById('input-num-grupos').value = _numGrupos;
  actualizarDistribucion();
  renderizarCabezas();
  elegirModoGrupos('sorteo');

  const sugerenciaEl = document.getElementById('sugerencia-grupos');
  sugerenciaEl.innerHTML = `
    <i class="fa-solid fa-lightbulb mr-2"></i>
    <strong>${total} jugadores</strong> — se sugiere ${_numGrupos} grupo(s) de ~${Math.ceil(total / _numGrupos)} equipos.
  `;
}

function elegirModoGrupos(modo) {
  _modoSorteo = modo;
  const manual = modo === 'manual';
  document.getElementById('btn-modo-sorteo').classList.toggle('active', !manual);
  document.getElementById('btn-modo-manual-grupos').classList.toggle('active', manual);
  document.getElementById('asignacion-manual-grupos').classList.toggle('hidden', !manual);
  const btn = document.getElementById('btn-realizar-sorteo');
  btn.innerHTML = manual
    ? '<i class="fa-solid fa-check mr-2"></i>Confirmar grupos'
    : '<i class="fa-solid fa-shuffle mr-2"></i>Realizar sorteo';
  btn.onclick = manual ? aplicarGruposManual : realizarSorteo;
  if (manual) renderizarAsignacionManual();
}

/** Cada grupo necesita al menos dos jugadores para tener partidos (FR-021). */
function cambiarNumGrupos(delta) {
  const nuevo = _numGrupos + delta;
  if (nuevo < 1) return;
  if (nuevo > Math.floor(estado.jugadores.length / 2)) {
    mostrarToast('Cada grupo necesita al menos 2 jugadores', 'error');
    return;
  }
  const asignacion = _modoSorteo === 'manual' ? leerGruposManual() : null;
  _numGrupos = nuevo;
  document.getElementById('input-num-grupos').value = nuevo;
  actualizarDistribucion();
  renderizarCabezas();
  if (asignacion) renderizarAsignacionManual(asignacion);
}

function sugerirGrupos(total) {
  if (total <= 4) return 1;
  if (total <= 6) return 2;
  if (total <= 9) return 3;
  if (total <= 12) return 3;
  if (total <= 16) return 4;
  return Math.ceil(total / 4);
}

function actualizarDistribucion() {
  const total = estado.jugadores.length;
  const porGrupo = Math.ceil(total / _numGrupos);
  const resto = total % _numGrupos;
  let texto = '';
  if (resto === 0) {
    texto = `${_numGrupos} grupo(s) de ${porGrupo} equipos`;
  } else {
    const grandes = resto;
    const pequenos = _numGrupos - grandes;
    texto = `${grandes} grupo(s) de ${porGrupo} + ${pequenos} grupo(s) de ${porGrupo - 1} equipos`;
  }
  document.getElementById('distribucion-grupos').textContent = texto;
}

function renderizarCabezas() {
  const container = document.getElementById('lista-cabezas');
  container.innerHTML = '';
  for (let g = 0; g < _numGrupos; g++) {
    const row = document.createElement('div');
    row.className = 'cabeza-select-row';
    const opts = estado.jugadores.map(j =>
      `<option value="${escHtml(j.id)}">${escHtml(j.nombre)} (${escHtml(j.equipo)})</option>`
    ).join('');
    row.innerHTML = `
      <label>Grupo ${letraGrupo(g)}</label>
      <select data-grupo="${g}">
        <option value="">— Sin cabeza —</option>
        ${opts}
      </select>
    `;
    container.appendChild(row);
  }
}

function letraGrupo(i) {
  return String.fromCharCode(65 + i);
}

function obtenerCabezas() {
  const selects = document.querySelectorAll('#lista-cabezas select');
  const cabezas = {};
  selects.forEach(sel => {
    if (sel.value) cabezas[parseInt(sel.dataset.grupo)] = sel.value;
  });
  return cabezas;
}

function realizarSorteo() {
  const cabezas = obtenerCabezas();
  const cabezasArr = Object.values(cabezas);

  // Validar que no haya cabezas duplicadas 
  if (new Set(cabezasArr).size !== cabezasArr.length) {
    mostrarToast('El mismo jugador no puede ser cabeza en dos grupos', 'error');
    return;
  }

  const mezclados = mezclar(estado.jugadores.map(j => j.id));
  const gruposTemp = repartirEnGrupos(mezclados, _numGrupos, cabezas).map((jugadoresIds, g) => ({
    id: nuevoId(),
    nombre: `Grupo ${letraGrupo(g)}`,
    jugadoresIds
  }));

  mostrarModalSorteo(gruposTemp);
}

function mostrarModalSorteo(grupos) {
  const modal = document.getElementById('modal-sorteo');
  const bombo = document.getElementById('sorteo-bombo');
  const msg = document.getElementById('sorteo-msg');
  const sub = document.getElementById('sorteo-sub');
  const resultado = document.getElementById('sorteo-resultado');
  const btnConfirmar = document.getElementById('btn-sorteo-confirmar');

  resultado.innerHTML = '';
  btnConfirmar.classList.add('hidden');
  detenerSorteo();
  abrirModal(modal.id);
  bombo.classList.add('spinning');
  msg.textContent = 'REALIZANDO SORTEO';
  sub.textContent = 'Asignando jugadores a grupos...';

  // Animación: mostrar jugadores uno a uno
  const todosJugadores = grupos.flatMap(g =>
    g.jugadoresIds.map(jid => ({ jugador: jugadorPorId(jid), grupo: g.nombre }))
  );

  let i = 0;
  _intervaloSorteo = setInterval(() => {
    if (i >= todosJugadores.length) {
      detenerSorteo();
      msg.textContent = 'SORTEO COMPLETADO';
      sub.textContent = `${estado.jugadores.length} jugadores asignados`;
      btnConfirmar.classList.remove('hidden');

      // Guardar grupos temporalmente para confirmar
      btnConfirmar.onclick = () => confirmarSorteo(grupos);
      return;
    }

    const { jugador, grupo } = todosJugadores[i];
    const item = document.createElement('div');
    item.className = 'sorteo-jugador-item';
    item.innerHTML = `
      <div>
        <div class="font-semibold text-sm">${escHtml(jugador?.nombre || '?')}</div>
        <div class="text-xs text-gray-400">${escHtml(jugador?.equipo || '')}</div>
      </div>
      <span class="sorteo-grupo-badge">${escHtml(grupo)}</span>
    `;
    resultado.appendChild(item);
    resultado.scrollTop = resultado.scrollHeight;
    i++;
  }, movimientoReducido() ? 0 : 200);
}

function confirmarSorteo(grupos) {
  if (!iniciarFaseGrupos(grupos, 'Sorteo confirmado. ¡Comienza el torneo!')) return;
  cerrarModalConAnimacion('modal-sorteo');
}

/** Único punto que arranca la fase de grupos, venga de sorteo o de reparto manual. */
function iniciarFaseGrupos(grupos, mensaje) {
  const chico = grupos.find(g => g.jugadoresIds.length < 2);
  if (chico) {
    mostrarToast(`${chico.nombre} necesita al menos 2 jugadores`, 'error');
    return false;
  }
  estado.grupos = grupos;
  estado.partidos_grupos = generarCalendarioGrupos(estado.grupos, estado.configFormato.grupos);
  estado.fase = 'fase_grupos';
  grupoActivo = 0;
  const guardado = guardar();
  mostrarPantalla('dashboard');
  renderizarDashboard();
  renderizarFaseGrupos();
  avisarSiGuardado(guardado, mensaje);
  return true;
}

/** @returns {string[][]} ids por grupo, sin contar los que siguen sin asignar */
function leerGruposManual() {
  return [...document.querySelectorAll('.grupo-manual-list')]
    .map(c => [...c.querySelectorAll('.draggable-jugador')].map(el => el.dataset.jugadorId));
}

function aplicarGruposManual() {
  const reparto = leerGruposManual();
  const asignados = new Set(reparto.flat());
  const faltan = estado.jugadores.filter(j => !asignados.has(j.id)).map(j => j.nombre);
  if (faltan.length > 0) {
    mostrarToast(`Falta asignar: ${faltan.slice(0, 3).join(', ')}${faltan.length > 3 ? ` y ${faltan.length - 3} más` : ''}`, 'error');
    return;
  }
  iniciarFaseGrupos(reparto.map((jugadoresIds, i) => ({
    id: nuevoId(),
    nombre: `Grupo ${letraGrupo(i)}`,
    jugadoresIds
  })), 'Grupos creados. ¡Comienza el torneo!');
}

/** @param {string[][]} [previa] reparto a conservar al cambiar la cantidad de grupos */
function renderizarAsignacionManual(previa = []) {
  const container = document.getElementById('grupos-manual-container');
  container.innerHTML = '';

  for (let g = 0; g < _numGrupos; g++) {
    const div = document.createElement('div');
    div.innerHTML = `
      <p class="text-sm font-bold text-gold mb-2">Grupo ${letraGrupo(g)}</p>
      <div class="grupo-drop-zone grupo-manual-list" data-grupo="${g}" id="grupo-drop-${g}"></div>
    `;
    container.appendChild(div);
  }

  // Pool de jugadores sin asignar
  const pool = document.createElement('div');
  pool.innerHTML = `
    <p class="text-sm font-bold text-gray-400 mb-2 mt-4">Sin asignar</p>
    <div class="grupo-drop-zone" id="grupo-drop-pool"></div>
  `;
  container.appendChild(pool);

  // Agregar jugadores al pool
  const poolList = document.getElementById('grupo-drop-pool');
  estado.jugadores.forEach(j => {
    const g = previa.findIndex(ids => ids.includes(j.id));
    const destino = g >= 0 && g < _numGrupos ? document.getElementById(`grupo-drop-${g}`) : poolList;
    destino.appendChild(crearDraggableJugador(j));
  });

  // Drag & drop
  configurarDragDrop(container);
}

function crearDraggableJugador(j) {
  const el = document.createElement('div');
  el.className = 'draggable-jugador';
  el.dataset.jugadorId = j.id;
  el.draggable = true;
  el.innerHTML = `
    <i class="fa-solid fa-grip-vertical text-gray-500 text-xs"></i>
    <div>
      <div class="text-sm font-semibold">${escHtml(j.nombre)}</div>
      <div class="text-xs text-gray-400">${escHtml(j.equipo)}</div>
    </div>
  `;
  return el;
}

function configurarDragDrop(container) {
  let dragged = null;

  container.addEventListener('dragstart', e => {
    if (e.target.classList.contains('draggable-jugador')) {
      dragged = e.target;
      e.target.classList.add('dragging');
    }
  });

  container.addEventListener('dragend', e => {
    if (e.target.classList.contains('draggable-jugador')) {
      e.target.classList.remove('dragging');
      dragged = null;
    }
  });

  container.querySelectorAll('.grupo-drop-zone').forEach(zone => {
    zone.addEventListener('dragover', e => {
      e.preventDefault();
      zone.classList.add('over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('over');
      if (dragged) zone.appendChild(dragged);
    });
  });
}

// ── CÁLCULO DE POSICIONES (delega en motor.js) ───────────────

function posicionesDeGrupo(grupoId) {
  const grupo = grupoPorId(grupoId);
  if (!grupo) return [];
  const partidosGrupo = estado.partidos_grupos.filter(p => p.grupoId === grupoId);
  return calcularPosiciones(partidosGrupo, grupo.jugadoresIds);
}

function clasificadosGeneral() {
  const gruposConPosiciones = estado.grupos.map(g => ({
    grupoId: g.id,
    grupoNombre: g.nombre,
    posiciones: posicionesDeGrupo(g.id)
  }));
  return calcularClasificadosGeneral(gruposConPosiciones);
}

// ── PANTALLA 2 — FASE DE GRUPOS ──────────────────────────────

// Reordenamiento FLIP (First-Last-Invert-Play) de una tabla de posiciones:
// captura la posición Y de cada fila (por jugador) antes de re-renderizar, y
// tras el render aplica un translateY inverso que se anima a 0 — así se ve el
// movimiento entre posiciones en vez de un salto directo. Filas nuevas (sin
// posición previa) usan la entrada .fila-nueva en su lugar.
function capturarPosicionesTabla(tbodySelector) {
  const posiciones = new Map();
  document.querySelectorAll(`${tbodySelector} tr[data-jugador-id]`).forEach(tr => {
    posiciones.set(tr.dataset.jugadorId, tr.getBoundingClientRect().top);
  });
  return posiciones;
}

function animarReordenTabla(tbodySelector, posicionesAntes) {
  const filas = document.querySelectorAll(`${tbodySelector} tr[data-jugador-id]`);
  filas.forEach(tr => {
    const antes = posicionesAntes.get(tr.dataset.jugadorId);
    if (antes === undefined) {
      tr.classList.add('fila-nueva');
      return;
    }
    const delta = antes - tr.getBoundingClientRect().top;
    if (Math.abs(delta) < 1) return;
    tr.style.transition = 'none';
    tr.style.transform = `translateY(${delta}px)`;
    requestAnimationFrame(() => {
      tr.style.transition = '';
      tr.style.transform = '';
    });
  });
}

function renderizarFaseGrupos() {
  const tabsEl = document.getElementById('grupos-tabs');
  const contentEl = document.getElementById('grupos-content');
  const posicionesAntes = capturarPosicionesTabla('#grupos-content .standings-table tbody');
  tabsEl.innerHTML = '';
  contentEl.innerHTML = '';

  estado.grupos.forEach((grupo, idx) => {
    // Tab
    const tab = document.createElement('button');
    tab.className = `grupo-tab ${idx === grupoActivo ? 'active' : ''}`;
    tab.textContent = grupo.nombre;
    tab.onclick = () => {
      grupoActivo = idx;
      renderizarFaseGrupos();
    };
    tabsEl.appendChild(tab);
  });

  const grupo = estado.grupos[grupoActivo];
  if (!grupo) return;

  // Tabla de posiciones
  const posiciones = posicionesDeGrupo(grupo.id);
  const tablaHTML = `
    <div class="card-glass mb-4 overflow-hidden">
      <div class="px-4 py-3 border-b border-white/8">
        <h3 class="font-bebas text-lg text-gold tracking-wider">${escHtml(grupo.nombre)} — Posiciones</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="standings-table w-full">
          <thead>
            <tr>
              <th>Jugador</th>
              <th>PJ</th><th>PG</th><th>PE</th><th>PP</th>
              <th>GF</th><th>GC</th><th>DG</th><th>PTS</th>
            </tr>
          </thead>
          <tbody>
            ${posiciones.map((s, i) => {
              const j = jugadorPorId(s.id);
              return `<tr class="${i === 0 ? 'leader' : ''}" data-jugador-id="${escHtml(s.id)}">
                <td>
                  <div class="player-name">${escHtml(j?.nombre || '?')}</div>
                  <div class="text-xs text-gray-400">${escHtml(j?.equipo || '')}</div>
                </td>
                <td>${s.pj}</td><td>${s.pg}</td><td>${s.pe}</td><td>${s.pp}</td>
                <td>${s.gf}</td><td>${s.gc}</td><td>${s.dg > 0 ? '+' : ''}${s.dg}</td>
                <td class="font-bold text-gold">${s.pts}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  contentEl.insertAdjacentHTML('beforeend', tablaHTML);
  animarReordenTabla('#grupos-content .standings-table tbody', posicionesAntes);

  // Partidos del grupo (separados en Ida/Vuelta cuando el formato lo requiere)
  const partidos = estado.partidos_grupos.filter(p => p.grupoId === grupo.id);
  const idaVueltaGrupos = estado.configFormato.grupos === 'ida_vuelta';
  const listaPartidosHTML = idaVueltaGrupos
    ? `
      <p class="text-xs font-bold text-gray-400 uppercase tracking-wider px-1 pt-2">Ida</p>
      ${partidos.filter(p => !p.vuelta).map(p => renderizarMatchCard(p, 'grupo')).join('')}
      <p class="text-xs font-bold text-gray-400 uppercase tracking-wider px-1 pt-3">Vuelta</p>
      ${partidos.filter(p => p.vuelta).map(p => renderizarMatchCard(p, 'grupo')).join('')}
    `
    : partidos.map(p => renderizarMatchCard(p, 'grupo')).join('');
  const partidosHTML = `
    <div class="card-glass overflow-hidden">
      <div class="px-4 py-3 border-b border-white/8">
        <h3 class="font-bebas text-lg text-gold tracking-wider">${escHtml(grupo.nombre)} — Partidos</h3>
      </div>
      <div class="p-3 space-y-2">
        ${listaPartidosHTML}
      </div>
    </div>
  `;
  contentEl.insertAdjacentHTML('beforeend', partidosHTML);

  // Eventos en los match cards
  contentEl.querySelectorAll('.match-card').forEach(card => {
    card.addEventListener('click', () => {
      const pid = card.dataset.partidoId;
      const tipo = card.dataset.tipo;
      abrirModalResultado(pid, tipo);
    });
  });

  // Verificar si todos los partidos de grupos están jugados
  verificarFinFaseGrupos();
}

function renderizarMatchCard(partido, tipo) {
  const local = jugadorPorId(partido.localId);
  const visitante = jugadorPorId(partido.visitanteId);
  const jugado = partido.jugado;

  const scoreLocal = jugado ? partido.golesLocal : null;
  const scoreVisitante = jugado ? partido.golesVisitante : null;

  return `
    <div class="match-card ${jugado ? 'completed' : ''}" data-partido-id="${escHtml(partido.id)}" data-tipo="${tipo}">
      <div class="match-player">
        <div class="match-player-name">${escHtml(local?.nombre || '?')}</div>
        <div class="match-player-team">${escHtml(local?.equipo || '')}</div>
      </div>
      <div class="match-score">
        <div class="score-badge ${!jugado ? 'pending' : ''}">${jugado ? scoreLocal : '-'}</div>
        <span class="text-gray-500 text-xs font-bold">VS</span>
        <div class="score-badge ${!jugado ? 'pending' : ''}">${jugado ? scoreVisitante : '-'}</div>
      </div>
      <div class="match-player text-right">
        <div class="match-player-name">${escHtml(visitante?.nombre || '?')}</div>
        <div class="match-player-team">${escHtml(visitante?.equipo || '')}</div>
      </div>
      <div class="match-status-icon">
        ${jugado
          ? '<i class="fa-solid fa-circle-check text-green-400 text-base"></i>'
          : '<i class="fa-regular fa-circle text-gray-600 text-base"></i>'}
      </div>
    </div>
  `;
}

function verificarFinFaseGrupos() {
  const total = estado.partidos_grupos.length;
  const jugados = estado.partidos_grupos.filter(p => p.jugado).length;
  if (total > 0 && jugados === total && estado.fase === 'fase_grupos') {
    // Mostrar botón de avanzar en el content
    const content = document.getElementById('grupos-content');
    if (!content.querySelector('#btn-avanzar-clasificados')) {
      const btn = document.createElement('button');
      btn.id = 'btn-avanzar-clasificados';
      btn.className = 'btn-primary w-full mt-4';
      btn.innerHTML = '<i class="fa-solid fa-flag-checkered mr-2"></i>Todos los partidos jugados — Definir clasificados';
      btn.onclick = () => {
        estado.fase = 'clasificados';
        guardar();
        mostrarPantalla('clasificados');
        renderizarClasificados();
        actualizarNavTab('dashboard');
      };
      content.appendChild(btn);
    }
  }
}

// ── MODAL RESULTADO ──────────────────────────────────────────

// Con este partido se conoce el global: es partido único o el otro ya se jugó.
// Vale para cualquiera de los dos, también al corregir la ida (FR-010).
function completaCruce(partido) {
  const otro = otroLegDeCruce(partido);
  return !otro || otro.jugado;
}

function ultimoLegDeCruce(cruceId) {
  return legsDeCruce(cruceId).sort((a, b) => (a.leg || 1) - (b.leg || 1)).pop();
}

function otroLegDeCruce(partido) {
  return estado.partidos_eliminacion.find(p => p.cruceId === partido.cruceId && p.id !== partido.id) || null;
}

// Agregado prospectivo (A = partido.localId, B = partido.visitanteId) usando
// el otro leg ya jugado (si existe) + los valores que el usuario está por guardar.
function calcularAgregadoProspectivo(partido, glInput, gvInput) {
  let golesA = glInput;
  let golesB = gvInput;
  const otro = otroLegDeCruce(partido);
  if (otro && otro.jugado) {
    if (otro.localId === partido.localId) {
      golesA += otro.golesLocal;
      golesB += otro.golesVisitante;
    } else {
      golesA += otro.golesVisitante;
      golesB += otro.golesLocal;
    }
  }
  return { golesA, golesB };
}

// FR-004a: con configFormato.penales === true, el organizador puede igual
// elegir definir el desempate a mano (lesión, acuerdo, etc.) en vez de
// jugar penales. Este flag de UI (no de estado del torneo) alterna qué
// modo se muestra dentro de #penales-section; se resetea en cada apertura
// del modal (abrirModalResultado).
let _desempateModoManual = false;

function actualizarSeccionDesempate() {
  const penaSection = document.getElementById('penales-section');
  const alternarBtn = document.getElementById('btn-desempate-alternar');
  if (!partidoEditando || partidoEditando.tipo !== 'eliminacion') {
    penaSection.classList.add('hidden');
    return;
  }
  const partido = partidoEditando.partido;
  const gl = parseInt(document.getElementById('input-goles-local').value) || 0;
  const gv = parseInt(document.getElementById('input-goles-visitante').value) || 0;

  if (!completaCruce(partido)) {
    penaSection.classList.add('hidden');
    return;
  }
  const { golesA, golesB } = calcularAgregadoProspectivo(partido, gl, gv);
  const hayEmpate = golesA === golesB;
  penaSection.classList.toggle('hidden', !hayEmpate);
  if (!hayEmpate) return;

  const local = jugadorPorId(partido.localId);
  const visitante = jugadorPorId(partido.visitanteId);
  // Con penales:true, el modo manual es una alternativa explícita, no el
  // único camino (FR-004a) — con penales:false, manual es el único modo.
  const usarPenales = estado.configFormato.penales && !_desempateModoManual;

  document.getElementById('penales-titulo').textContent = usarPenales
    ? 'Empate — define por penales:'
    : 'Empate — elige quién avanza:';
  document.getElementById('penal-local-text').textContent = usarPenales
    ? `${local?.nombre || '?'} gana penales`
    : `Avanza ${local?.nombre || '?'}`;
  document.getElementById('penal-visitante-text').textContent = usarPenales
    ? `${visitante?.nombre || '?'} gana penales`
    : `Avanza ${visitante?.nombre || '?'}`;

  if (estado.configFormato.penales) {
    alternarBtn.classList.remove('hidden');
    alternarBtn.textContent = usarPenales
      ? '¿No van a jugar penales? Definir manualmente quién avanza'
      : 'Volver a definir por penales';
  } else {
    alternarBtn.classList.add('hidden');
  }
}

function abrirModalResultado(partidoId, tipo) {
  const partido = tipo === 'grupo'
    ? estado.partidos_grupos.find(p => p.id === partidoId)
    : estado.partidos_eliminacion.find(p => p.id === partidoId);
  if (!partido) return;

  partidoEditando = { partido, tipo };

  const local = jugadorPorId(partido.localId);
  const visitante = jugadorPorId(partido.visitanteId);

  const sufijoLeg = tipo === 'eliminacion' && legsDeCruce(partido.cruceId).length > 1
    ? ` (${partido.leg === 2 ? 'vuelta' : 'ida'})` : '';
  document.getElementById('resultado-local-nombre').textContent = `${local?.nombre || '?'} (${local?.equipo || ''})${sufijoLeg}`;
  document.getElementById('resultado-visitante-nombre').textContent = `${visitante?.nombre || '?'} (${visitante?.equipo || ''})`;
  document.getElementById('input-goles-local').value = partido.jugado ? partido.golesLocal : 0;
  document.getElementById('input-goles-visitante').value = partido.jugado ? partido.golesVisitante : 0;

  if (tipo === 'eliminacion') {
    document.querySelectorAll('.penal-btn').forEach(b => b.classList.remove('active'));
    const { desempateGanadorId, desempateTipo } = ultimoLegDeCruce(partido.cruceId);
    _desempateModoManual = desempateTipo === 'manual';
    if (desempateGanadorId) {
      const winner = desempateGanadorId === partido.localId ? 'local' : 'visitante';
      document.querySelector(`.penal-btn[data-winner="${winner}"]`)?.classList.add('active');
    }
  }
  actualizarSeccionDesempate();

  abrirModal('modal-resultado');
  setTimeout(() => { if (!_opcionesActivas) document.getElementById('input-goles-local').select(); }, 100);
}

function guardarResultado() {
  if (!partidoEditando) return;
  const { partido, tipo } = partidoEditando;

  const gl = Number(document.getElementById('input-goles-local').value);
  const gv = Number(document.getElementById('input-goles-visitante').value);
  const inputsLlenos = ['input-goles-local', 'input-goles-visitante'].every(id => document.getElementById(id).value !== '');

  if (!inputsLlenos || ![gl, gv].every(g => Number.isInteger(g) && g >= 0 && g <= 99)) {
    mostrarToast('Resultado inválido: usa números de 0 a 99', 'error');
    return;
  }
  if (tipo === 'grupo') guardarResultadoGrupo(partido, gl, gv);
  else guardarResultadoEliminacion(partido, gl, gv);
}

function guardarResultadoGrupo(partido, gl, gv) {
  const aplicar = () => {
    Object.assign(partido, { golesLocal: gl, golesVisitante: gv, jugado: true });
    const guardado = guardar();
    cerrarModalResultado();
    renderizarFaseGrupos();
    renderizarDashboard();
    avisarSiGuardado(guardado, 'Resultado guardado');
  };

  const conEliminacion = ['eliminacion', 'finalizado'].includes(estado.fase);
  if (!conEliminacion || !cambiaClasificacion(partido, gl, gv)) { aplicar(); return; }

  mostrarOpciones({
    titulo: 'CAMBIA LA CLASIFICACIÓN',
    mensaje: 'Este resultado cambia el orden de la tabla y la eliminación ya empezó. ¿Qué quieres hacer?',
    opciones: [
      { texto: 'Guardar y mantener la eliminación', clase: 'btn-primary', accion: aplicar },
      { texto: 'Guardar y volver a definir clasificados', clase: 'btn-danger', accion: () => { aplicar(); volverADefinirClasificados(); } }
    ]
  });
}

/** Simula el resultado y compara el orden de los clasificados, sin dejar cambios. */
function cambiaClasificacion(partido, gl, gv) {
  const orden = () => clasificadosGeneral().map(s => s.id).join();
  const antes = orden();
  const { golesLocal, golesVisitante, jugado } = partido;
  Object.assign(partido, { golesLocal: gl, golesVisitante: gv, jugado: true });
  const despues = orden();
  Object.assign(partido, { golesLocal, golesVisitante, jugado });
  return antes !== despues;
}

/** Borra la eliminación y vuelve a la selección, con los mismos jugadores marcados. */
function volverADefinirClasificados() {
  _seleccionados = new Set(estado.clasificados);
  Object.assign(estado, { clasificados: [], cruces: [], partidos_eliminacion: [], campeon: null, fase: 'clasificados' });
  rondaActiva = 0;
  guardar();
  ocultarArmadoCruces();
  mostrarPantalla('clasificados');
  renderizarClasificados();
}

function guardarResultadoEliminacion(partido, gl, gv) {
  let desempate = { desempateGanadorId: null, desempateTipo: null };
  const agregado = calcularAgregadoProspectivo(partido, gl, gv);
  if (completaCruce(partido) && agregado.golesA === agregado.golesB) {
    const penalActivo = document.querySelector('.penal-btn.active');
    if (!penalActivo) {
      mostrarToast(estado.configFormato.penales
        ? 'En empate debes definir quién gana los penales'
        : 'En empate debes elegir quién avanza', 'error');
      return;
    }
    desempate = {
      desempateGanadorId: penalActivo.dataset.winner === 'local' ? partido.localId : partido.visitanteId,
      desempateTipo: (estado.configFormato.penales && !_desempateModoManual) ? 'penales' : 'manual'
    };
  }

  // El desempate vive siempre en el último partido del cruce, aunque se edite la ida
  const ultimoId = ultimoLegDeCruce(partido.cruceId).id;
  const partidos = estado.partidos_eliminacion.map(p => ({
    ...p,
    ...(p.id === partido.id ? { golesLocal: gl, golesVisitante: gv, jugado: true } : {}),
    ...(p.id === ultimoId ? desempate : {})
  }));
  const cuadro = reconstruirCuadro(estado.cruces, partidos, estado.configFormato);

  const aplicar = () => {
    const guardado = aplicarCuadro(cuadro);
    cerrarModalResultado();
    renderizarEliminacion();
    renderizarDashboard();
    avisarSiGuardado(guardado, 'Resultado guardado');
  };

  if (cuadro.descartados.length === 0 && !(estado.campeon && !cuadro.campeon)) { aplicar(); return; }
  mostrarOpciones({
    titulo: 'CAMBIA QUIÉN AVANZA',
    mensaje: cuadro.descartados.length > 0
      ? 'Al guardar se borrarán estos resultados, porque dependían de este cruce:'
      : 'Al guardar, el torneo dejará de tener campeón hasta completar los cruces pendientes.',
    lista: cuadro.descartados.map(describirPartido),
    opciones: [{ texto: 'Guardar y rehacer esos partidos', clase: 'btn-danger', accion: aplicar }]
  });
}

/** Lleva al estado el resultado de reconstruirCuadro(). @returns {boolean} si se guardó */
function aplicarCuadro(cuadro) {
  const rondaAntes = Math.max(-1, ...estado.cruces.map(c => c.ronda));
  estado.cruces = cuadro.cruces;
  estado.partidos_eliminacion = cuadro.partidos;
  estado.campeon = cuadro.campeon;
  estado.fase = cuadro.campeon ? 'finalizado' : 'eliminacion';
  const rondaMax = Math.max(0, ...estado.cruces.map(c => c.ronda));
  if (rondaMax > rondaAntes || rondaActiva > rondaMax) rondaActiva = rondaMax;
  return guardar();
}

function describirPartido(p) {
  const leg = legsDeCruce(p.cruceId).length > 1 ? (p.leg === 2 ? ' (vuelta)' : ' (ida)') : '';
  return `${nombreRondaEliminacion(p.ronda)}${leg}: ${jugadorPorId(p.localId)?.nombre || '?'} ${p.golesLocal}-${p.golesVisitante} ${jugadorPorId(p.visitanteId)?.nombre || '?'}`;
}

function cerrarModalResultado() {
  cerrarModalConAnimacion('modal-resultado');
  partidoEditando = null;
}

// ── PANTALLA 3 — CLASIFICADOS ────────────────────────────────

// IDs de jugadores seleccionados para clasificar (Set)
let _seleccionados = new Set();

function renderizarClasificados() {
  // Restaurar selección desde estado si ya se definieron clasificados
  if (estado.clasificados.length > 0 && _seleccionados.size === 0) {
    _seleccionados = new Set(estado.clasificados);
  }
  const general = clasificadosGeneral();
  const tablaEl = document.getElementById('tabla-clasificados');
  tablaEl.innerHTML = '';

  general.forEach((s, i) => {
    const j = jugadorPorId(s.id);
    const sel = _seleccionados.has(s.id);
    const row = document.createElement('div');
    row.className = `clasificado-row ${sel ? 'selected' : ''}`;
    row.dataset.jugadorId = s.id;
    row.innerHTML = `
      <div class="cl-check"><i class="fa-solid fa-check"></i></div>
      <div class="cl-rank">${i + 1}</div>
      <div class="cl-info">
        <div class="cl-nombre">${escHtml(j?.nombre || '?')}</div>
        <div class="cl-detalle">${escHtml(j?.equipo || '')} &middot; ${escHtml(s.grupoNombre)} &middot; ${s.pj} PJ</div>
      </div>
      <div class="cl-pts">${s.pts}</div>
    `;
    row.addEventListener('click', () => toggleClasificado(s.id));
    tablaEl.appendChild(row);
  });

  // Footer con contador
  const footer = document.createElement('div');
  footer.className = 'clasificados-counter';
  footer.id = 'clasificados-footer';
  footer.innerHTML = `
    <span style="color:var(--gray-text);font-size:12px">seleccionados</span>
    <span class="clasificados-counter-num" id="clasificados-count-num">0</span>
  `;
  tablaEl.appendChild(footer);

  actualizarContadorClasificados();
}

function toggleClasificado(jugadorId) {
  if (_seleccionados.has(jugadorId)) {
    _seleccionados.delete(jugadorId);
  } else {
    _seleccionados.add(jugadorId);
  }
  // Actualizar UI de la fila
  const row = document.querySelector(`.clasificado-row[data-jugador-id="${jugadorId}"]`);
  if (row) row.classList.toggle('selected', _seleccionados.has(jugadorId));
  ocultarArmadoCruces();
  actualizarContadorClasificados();
}

/** Los cruces armados dejan de valer si cambia quién clasifica. */
function ocultarArmadoCruces() {
  ['cruces-setup', 'btn-confirmar-clasificados', 'cruces-validation'].forEach(id => {
    document.getElementById(id)?.classList.add('hidden');
  });
}

function seleccionarTopN(n) {
  const general = clasificadosGeneral();
  _seleccionados = new Set(general.slice(0, n).map(s => s.id));
  // Refrescar checkmarks
  document.querySelectorAll('.clasificado-row').forEach(row => {
    row.classList.toggle('selected', _seleccionados.has(row.dataset.jugadorId));
  });
  ocultarArmadoCruces();
  actualizarContadorClasificados();
}

function actualizarContadorClasificados() {
  const n = _seleccionados.size;
  const countEl = document.getElementById('clasificados-count');
  const countNumEl = document.getElementById('clasificados-count-num');
  const warning = document.getElementById('clasificados-warning');
  const warningMsg = document.getElementById('clasificados-warning-msg');
  const btnArmar = document.getElementById('btn-armar-cruces');

  if (countEl) countEl.textContent = `${n} seleccionados`;
  if (countNumEl) countNumEl.textContent = n;

  const esValido = n >= 2;
  const pases = esValido ? tamanoCuadro(n) - n : 0;

  if (warning) {
    warning.classList.toggle('hidden', esValido && pases === 0);
    if (!esValido) warningMsg.textContent = 'Selecciona al menos 2 jugadores.';
    else if (pases === 1) warningMsg.textContent = 'El mejor clasificado tendrá pase directo a la segunda ronda.';
    else if (pases > 1) warningMsg.textContent = `Los ${pases} mejores tendrán pase directo a la segunda ronda.`;
  }

  if (btnArmar) btnArmar.classList.toggle('hidden', !esValido);
}

const PASE_DIRECTO = 'pase';

function clasificadosOrdenados() {
  return clasificadosGeneral().map(s => s.id).filter(id => _seleccionados.has(id));
}

function renderizarCruces() {
  const ordenados = clasificadosOrdenados();
  const container = document.getElementById('cruces-container');
  const hayPases = tamanoCuadro(ordenados.length) > ordenados.length;

  document.getElementById('cruces-setup').classList.remove('hidden');
  document.getElementById('btn-confirmar-clasificados').classList.remove('hidden');
  document.getElementById('cruces-validation').classList.add('hidden');
  container.innerHTML = '';

  const opts = ordenados.map((jid, i) => {
    const j = jugadorPorId(jid);
    return `<option value="${escHtml(jid)}">${i + 1}. ${escHtml(j?.nombre || '?')} (${escHtml(j?.equipo || '')})</option>`;
  }).join('');

  proponerCruces(ordenados).forEach((cruce, c) => {
    const div = document.createElement('div');
    div.className = 'cruce-row';
    div.innerHTML = `
      <div class="cruce-label">Cruce ${c + 1}</div>
      <div class="flex gap-2">
        <select data-cruce="${c}" data-pos="local" class="flex-1" aria-label="Cruce ${c + 1}, jugador 1">${opts}</select>
        <select data-cruce="${c}" data-pos="visitante" class="flex-1" aria-label="Cruce ${c + 1}, rival">
          ${hayPases ? `<option value="${PASE_DIRECTO}">Pase directo</option>` : ''}${opts}
        </select>
      </div>
    `;
    container.appendChild(div);
    const [local, visitante] = div.querySelectorAll('select');
    local.value = cruce.localId;
    visitante.value = cruce.visitanteId || PASE_DIRECTO;
    [local, visitante].forEach(sel => {
      sel.dataset.previo = sel.value;
      sel.addEventListener('change', () => intercambiarEnCruces(sel));
    });
  });
}

/**
 * Al elegir a alguien ya ubicado, intercambia los lugares: así cada
 * clasificado sigue apareciendo una sola vez y el cuadro nunca queda a medias.
 */
function intercambiarEnCruces(sel) {
  const selects = [...document.querySelectorAll('#cruces-container select')];
  const previo = sel.dataset.previo;
  const otro = selects.find(x => x !== sel && x.value === sel.value);
  const fijar = (x, valor) => { x.value = valor; x.dataset.previo = valor; };

  if (otro && previo === PASE_DIRECTO && otro.dataset.pos === 'local') {
    // El lugar que se libera es de jugador 1: lo ocupa su rival y ese cruce pasa a tener el pase
    const rival = selects.find(x => x.dataset.cruce === otro.dataset.cruce && x.dataset.pos === 'visitante');
    if (rival === sel || rival.value === PASE_DIRECTO) {
      sel.value = previo;
      mostrarToast('Ese jugador ya tiene pase directo. Cambia primero su cruce.', 'error');
      return;
    }
    fijar(otro, rival.value);
    fijar(rival, PASE_DIRECTO);
  } else if (otro) {
    fijar(otro, previo);
  }
  sel.dataset.previo = sel.value;
}

const MOTIVOS_CRUCES = {
  incompleto: 'Cada cruce necesita un jugador 1.',
  repetido: 'Hay un jugador en más de un cruce.',
  ausente: 'Falta ubicar a un clasificado.',
  cantidad: 'La cantidad de cruces no corresponde a los clasificados.'
};

function confirmarClasificados() {
  const clasificados = clasificadosOrdenados();
  if (clasificados.length < 2) { mostrarToast('Selecciona al menos 2 jugadores', 'error'); return; }

  const elegidos = [...document.querySelectorAll('#cruces-container .cruce-row')].map(row => {
    const [local, visitante] = [...row.querySelectorAll('select')].map(s => s.value);
    return { localId: local || null, visitanteId: visitante && visitante !== PASE_DIRECTO ? visitante : null };
  });
  const revision = validarCruces(elegidos, clasificados);
  document.getElementById('cruces-validation').classList.toggle('hidden', revision.valido);
  if (!revision.valido) {
    document.getElementById('cruces-validation-msg').textContent = MOTIVOS_CRUCES[revision.motivo];
    return;
  }

  const cruces = elegidos.map((c, posicion) => ({ id: nuevoId(), ronda: 0, posicion, ...c }));
  const { eliminacion, final } = estado.configFormato;
  const formatoRonda = cruces.length === 1 && final && final !== 'heredar' ? final : eliminacion;
  const partidos = generarPartidosEliminacion(cruces.filter(c => c.visitanteId), 0, formatoRonda);
  estado.clasificados = clasificados;
  rondaActiva = 0;
  const guardado = aplicarCuadro(reconstruirCuadro(cruces, partidos, estado.configFormato));
  mostrarPantalla('eliminacion');
  renderizarEliminacion();
  avisarSiGuardado(guardado, 'Fase eliminatoria iniciada');
}

// ── PANTALLA 4 — ELIMINACIÓN DIRECTA (orquesta motor.js) ─────

function legsDeCruce(cruceId) {
  return estado.partidos_eliminacion.filter(p => p.cruceId === cruceId);
}

function nombreRondaEliminacion(ronda) {
  const profundidad = Math.ceil(Math.log2(estado.clasificados.length || 2));
  return nombreDeRonda(Math.pow(2, profundidad - ronda)) || `Ronda ${ronda + 1}`;
}

function crucesDeRonda(ronda) {
  return estado.cruces.filter(c => c.ronda === ronda).sort((a, b) => a.posicion - b.posicion);
}

function renderizarEliminacion() {
  const tabsEl = document.getElementById('rondas-tabs');
  const container = document.getElementById('bracket-container');
  tabsEl.innerHTML = '';
  container.innerHTML = '';

  if (estado.partidos_eliminacion.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fa-solid fa-trophy"></i><p>La fase eliminatoria aún no ha comenzado</p></div>';
    return;
  }

  const rondas = [...new Set(estado.cruces.map(c => c.ronda))].sort((a, b) => a - b);

  rondas.forEach(ronda => {
    const tab = document.createElement('button');
    tab.className = `ronda-tab ${ronda === rondaActiva ? 'active' : ''}`;
    tab.textContent = nombreRondaEliminacion(ronda);
    tab.onclick = () => { rondaActiva = ronda; renderizarEliminacion(); };
    tabsEl.appendChild(tab);
  });

  const cruces = crucesDeRonda(rondaActiva);
  const partidosRonda = cruces.filter(c => c.visitanteId).flatMap(c => legsDeCruce(c.id));

  container.innerHTML = `<p class="bracket-phase-label">${escHtml(nombreRondaEliminacion(rondaActiva))}</p>`;

  const roundDiv = document.createElement('div');
  roundDiv.className = 'bracket-round';

  cruces.filter(c => !c.visitanteId).forEach(c => {
    const j = jugadorPorId(c.localId);
    const paseEl = document.createElement('div');
    paseEl.className = 'bracket-match bracket-pase';
    paseEl.innerHTML = `
      <div class="bracket-team winner">
        <div class="bracket-team-name">${escHtml(j?.nombre || '?')}<div class="text-xs text-gray-400 font-normal">${escHtml(j?.equipo || '')}</div></div>
      </div>
      <div class="bracket-pase-etiqueta">Pase directo</div>
    `;
    roundDiv.appendChild(paseEl);
  });

  partidosRonda.forEach(p => {
    const local = jugadorPorId(p.localId);
    const visitante = jugadorPorId(p.visitanteId);
    const localGanador = p.jugado && p.ganadorId === p.localId;
    const visitanteGanador = p.jugado && p.ganadorId === p.visitanteId;

    const idaVueltaCruce = legsDeCruce(p.cruceId).length > 1;
    const legLabel = idaVueltaCruce ? `<div class="text-xs text-center text-gray-400 mb-1">${p.leg === 2 ? 'VUELTA' : 'IDA'}</div>` : '';

    // Marcador agregado (solo en el leg 2, cuando ya se puede calcular)
    let agregadoHTML = '';
    if (idaVueltaCruce && p.leg === 2) {
      const otro = otroLegDeCruce(p);
      if (otro && otro.jugado && p.jugado) {
        const { golesA, golesB } = calcularAgregadoProspectivo(p, p.golesLocal, p.golesVisitante);
        agregadoHTML = `<div class="text-xs text-center text-gray-400 py-1 border-t border-white/8">Agregado: ${golesA}-${golesB}</div>`;
      }
    }

    const matchEl = document.createElement('div');
    matchEl.className = `bracket-match ${p.jugado ? 'completed' : ''}`;
    matchEl.dataset.partidoId = p.id;
    matchEl.dataset.tipo = 'eliminacion';
    matchEl.innerHTML = `
      ${legLabel}
      <div class="bracket-team ${localGanador ? 'winner' : ''}">
        <div class="bracket-team-name">${escHtml(local?.nombre || 'Por definir')}<div class="text-xs text-gray-400 font-normal">${escHtml(local?.equipo || '')}</div></div>
        <div class="bracket-team-score">${p.jugado ? p.golesLocal : '—'}</div>
      </div>
      <div class="bracket-team ${visitanteGanador ? 'winner' : ''}">
        <div class="bracket-team-name">${escHtml(visitante?.nombre || 'Por definir')}<div class="text-xs text-gray-400 font-normal">${escHtml(visitante?.equipo || '')}</div></div>
        <div class="bracket-team-score">${p.jugado ? p.golesVisitante : '—'}</div>
      </div>
      ${agregadoHTML}
      ${p.desempateGanadorId ? `<div class="text-xs text-center text-yellow-400 py-1 border-t border-white/8">${p.desempateTipo === 'manual' ? 'Definido a mano' : 'Penales'}: ${escHtml(jugadorPorId(p.desempateGanadorId)?.nombre || '?')}</div>` : ''}
    `;
    matchEl.addEventListener('click', () => abrirModalResultado(p.id, 'eliminacion'));
    roundDiv.appendChild(matchEl);
  });

  container.appendChild(roundDiv);

  // Campeón
  if (estado.campeon && estado.fase === 'finalizado') {
    const campeon = jugadorPorId(estado.campeon);
    const div = document.createElement('div');
    div.className = 'campeon-card mt-6 p-6 text-center';
    div.innerHTML = `
      <i class="fa-solid fa-trophy text-5xl text-gold mb-3 block"></i>
      <p class="font-bebas text-4xl text-gold tracking-widest glow-gold">CAMPEÓN</p>
      <p class="font-bebas text-3xl text-white mt-1">${escHtml(campeon?.nombre || '?')}</p>
      <p class="text-gold/70 text-sm mt-1">${escHtml(campeon?.equipo || '')}</p>
    `;
    container.appendChild(div);
  }
}

// ── PANTALLA 5 — DASHBOARD ───────────────────────────────────

function renderizarDashboard() {
  const faseTexto = document.getElementById('dashboard-fase-texto');
  if (faseTexto) faseTexto.textContent = FASES_TEXTO[estado.fase] || estado.fase;

  // Campeón
  const campeonDiv = document.getElementById('dashboard-campeon');
  if (estado.campeon && estado.fase === 'finalizado') {
    const campeon = jugadorPorId(estado.campeon);
    document.getElementById('campeon-nombre').textContent = campeon?.nombre || '?';
    document.getElementById('campeon-equipo').textContent = campeon?.equipo || '';
    campeonDiv.classList.remove('hidden');
    lanzarConfetti();
  } else {
    campeonDiv.classList.add('hidden');
  }

  // Grupos resumidos
  const gruposDiv = document.getElementById('dashboard-grupos');
  gruposDiv.innerHTML = '';
  if (estado.grupos.length > 0) {
    const titulo = document.createElement('h3');
    titulo.className = 'font-bebas text-xl text-gold tracking-wider mb-3';
    titulo.textContent = 'FASE DE GRUPOS';
    gruposDiv.appendChild(titulo);

    estado.grupos.forEach(g => {
      const pos = posicionesDeGrupo(g.id);
      const wrap = document.createElement('div');
      wrap.className = 'card-glass mb-3 overflow-hidden';
      wrap.innerHTML = `
        <div class="px-4 py-2 border-b border-white/8">
          <span class="font-bebas text-base text-gold tracking-wider">${escHtml(g.nombre)}</span>
        </div>
        <div class="overflow-x-auto">
          <table class="standings-table">
            <thead><tr>
              <th>Jugador</th><th>PTS</th><th>DG</th>
            </tr></thead>
            <tbody>
              ${pos.slice(0, 4).map((s, i) => {
                const j = jugadorPorId(s.id);
                return `<tr class="${i === 0 ? 'leader' : ''}">
                  <td><div class="player-name">${escHtml(j?.nombre || '?')}</div>
                      <div class="text-xs text-gray-400">${escHtml(j?.equipo || '')}</div></td>
                  <td class="font-bold text-gold">${s.pts}</td>
                  <td>${s.dg > 0 ? '+' : ''}${s.dg}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      gruposDiv.appendChild(wrap);
    });
  }

  // Llave resumida
  const llaveDiv = document.getElementById('dashboard-llave');
  llaveDiv.innerHTML = '';
  if (estado.partidos_eliminacion.length > 0) {
    const titulo = document.createElement('h3');
    titulo.className = 'font-bebas text-xl text-gold tracking-wider mb-3 mt-2';
    titulo.textContent = 'ELIMINACIÓN DIRECTA';
    llaveDiv.appendChild(titulo);

    const rondas = [...new Set(estado.cruces.map(c => c.ronda))].sort((a, b) => a - b);
    rondas.forEach(ronda => {
      const cruces = crucesDeRonda(ronda);
      const partidos = cruces.filter(c => c.visitanteId).flatMap(c => legsDeCruce(c.id));
      const pases = cruces.filter(c => !c.visitanteId).map(c => jugadorPorId(c.localId)?.nombre || '?');
      const seccion = document.createElement('div');
      seccion.className = 'mb-4';
      seccion.innerHTML = `<p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">${escHtml(nombreRondaEliminacion(ronda))}</p>`;
      if (pases.length > 0) {
        seccion.insertAdjacentHTML('beforeend', `<p class="dashboard-pases">Pase directo: ${escHtml(pases.join(', '))}</p>`);
      }
      partidos.forEach(p => {
        const local = jugadorPorId(p.localId);
        const visitante = jugadorPorId(p.visitanteId);
        const item = document.createElement('div');
        item.className = `card-glass p-3 mb-2 flex items-center justify-between gap-2 ${p.jugado ? 'border-green-500/20' : ''}`;
        item.innerHTML = `
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold ${p.ganadorId === p.localId ? 'text-gold' : ''}">${escHtml(local?.nombre || '?')}</div>
            <div class="text-xs text-gray-400">${escHtml(local?.equipo || '')}</div>
          </div>
          ${p.jugado
            ? `<div class="flex items-center gap-1 flex-shrink-0">
                <span class="font-bebas text-xl text-gold">${p.golesLocal}</span>
                <span class="text-gray-500 text-xs">-</span>
                <span class="font-bebas text-xl text-gold">${p.golesVisitante}</span>
               </div>`
            : `<div class="text-gray-500 text-sm flex-shrink-0">VS</div>`}
          <div class="flex-1 min-w-0 text-right">
            <div class="text-sm font-semibold ${p.ganadorId === p.visitanteId ? 'text-gold' : ''}">${escHtml(visitante?.nombre || '?')}</div>
            <div class="text-xs text-gray-400">${escHtml(visitante?.equipo || '')}</div>
          </div>
        `;
        seccion.appendChild(item);
      });
      llaveDiv.appendChild(seccion);
    });
  }

  actualizarHeader();
}

// ── CONFETTI ─────────────────────────────────────────────────

function lanzarConfetti() {
  // Puramente decorativo (el nombre/equipo del campeón ya se muestra en
  // texto aparte) — se omite por completo con movimiento reducido (FR-011).
  if (movimientoReducido()) return;
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;

  const colores = ['#c9a84c', '#e8c96d', '#ffffff', '#e63946', '#1a3a6e'];
  const particulas = Array.from({ length: 80 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height - canvas.height,
    r: Math.random() * 4 + 2,
    color: colores[Math.floor(Math.random() * colores.length)],
    speed: Math.random() * 2 + 1,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.2,
    opacity: 1
  }));

  let frame = 0;
  function animar() {
    if (frame > 200) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particulas.forEach(p => {
      p.y += p.speed;
      p.x += Math.sin(p.angle) * 0.5;
      p.angle += p.spin;
      p.opacity = Math.max(0, 1 - frame / 200);
      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.y > canvas.height) p.y = 0;
    });
    frame++;
    requestAnimationFrame(animar);
  }
  animar();
}

// ── EXPORTAR / IMPORTAR ──────────────────────────────────────

function descargarTexto(contenido, nombreArchivo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  a.click();
  URL.revokeObjectURL(url);
}

function exportarJSON() {
  try {
    const slugDefault = estado.competicion ? COMPETICIONES[estado.competicion].textos.nombreExportDefault : 'torneo';
    descargarTexto(JSON.stringify(estado, null, 2),
      `torneo_${(estado.meta.nombre || slugDefault).replace(/\s+/g, '_')}_${Date.now()}.json`);
    mostrarToast('Torneo exportado', 'success');
  } catch (e) {
    mostrarToast('Error al exportar', 'error');
  }
}

/** Revisa el archivo antes de tocar nada y pide permiso para reemplazar (FR-012 a FR-014). */
function importarJSON(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => mostrarToast('No se pudo leer el archivo', 'error');
  reader.onload = e => {
    let datos;
    try {
      datos = JSON.parse(e.target.result);
    } catch (err) {
      mostrarToast('El archivo no contiene un torneo', 'error');
      return;
    }
    const revision = validarTorneo(datos, opcionesValidacion());
    if (!revision.ok) { mostrarToast(revision.motivo, 'error'); return; }

    const hayTorneo = estado.jugadores.length > 0;
    if (!hayTorneo) { importarTorneoValidado(revision.torneo); return; }
    const entrante = revision.torneo.meta.nombre || COMPETICIONES[revision.torneo.competicion].nombre;
    mostrarOpciones({
      titulo: '¿REEMPLAZAR EL TORNEO?',
      mensaje: `"${entrante}" (${FASES_TEXTO[revision.torneo.fase]}) reemplazará a "${estado.meta.nombre || 'tu torneo actual'}". No se puede deshacer.`,
      opciones: [
        { texto: 'Exportar mi torneo actual', clase: 'btn-secondary', accion: exportarJSON, mantenerAbierto: true },
        { texto: 'Reemplazar', clase: 'btn-danger', accion: () => importarTorneoValidado(revision.torneo) }
      ]
    });
  };
  reader.readAsText(file);
}

function importarTorneoValidado(torneo) {
  const anterior = estado;
  adoptarTorneo(torneo);
  if (!guardar()) { estado = anterior; return; } // sin espacio: el torneo previo sigue guardado e intacto
  aplicarTema(estado.meta.tema);
  aplicarPaletaCompeticion(estado.competicion);
  irAFaseCorrecta();
  mostrarToast('Torneo importado correctamente', 'success');
}

/** Los datos guardados no se pueden usar: la app abre igual y no los borra sola (FR-017). */
function ofrecerRecuperacion() {
  _datosIlegibles = true;
  mostrarOpciones({
    titulo: 'NO PUDIMOS ABRIR TU TORNEO',
    mensaje: 'Los datos guardados en este dispositivo están dañados o son de otra versión. Descárgalos antes de empezar de nuevo.',
    cancelar: null,
    opciones: [
      { texto: 'Empezar de nuevo', clase: 'btn-danger', accion: () => mostrarOpciones({
        titulo: '¿BORRAR LOS DATOS?',
        mensaje: 'Se borrarán los datos que no se pudieron abrir. No se puede deshacer.',
        opciones: [{ texto: 'Borrar y empezar', clase: 'btn-danger', accion: limpiarStorage }],
        alCancelar: ofrecerRecuperacion
      }) },
      { texto: 'Descargar los datos', clase: 'btn-primary', mantenerAbierto: true,
        accion: () => descargarTexto(localStorage.getItem(CLAVE_LS) || '', `torneo_recuperado_${Date.now()}.json`) }
    ]
  });
}

function copiarResumen() {
  const nombreDefault = estado.competicion ? COMPETICIONES[estado.competicion].textos.nombreResumenDefault : 'Torneo';
  let texto = `== ${estado.meta.nombre || nombreDefault} ==\n\n`;
  texto += `Fase: ${FASES_TEXTO[estado.fase]}\n\n`;

  if (estado.grupos.length > 0) {
    texto += '=== FASE DE GRUPOS ===\n';
    estado.grupos.forEach(g => {
      texto += `\n${g.nombre}:\n`;
      const pos = posicionesDeGrupo(g.id);
      pos.forEach((s, i) => {
        const j = jugadorPorId(s.id);
        texto += `  ${i + 1}. ${j?.nombre} (${j?.equipo}) — ${s.pts} pts\n`;
      });
    });
  }

  if (estado.partidos_eliminacion.length > 0) {
    texto += '\n=== ELIMINACIÓN DIRECTA ===\n';
    estado.cruces.filter(c => !c.visitanteId).forEach(c => {
      texto += `  ${jugadorPorId(c.localId)?.nombre} — pase directo\n`;
    });
    estado.partidos_eliminacion.filter(p => p.jugado).forEach(p => {
      const local = jugadorPorId(p.localId);
      const visitante = jugadorPorId(p.visitanteId);
      texto += `  ${local?.nombre} ${p.golesLocal}-${p.golesVisitante} ${visitante?.nombre}\n`;
    });
  }

  if (estado.campeon) {
    const c = jugadorPorId(estado.campeon);
    texto += `\n=== CAMPEON: ${c?.nombre} (${c?.equipo}) ===\n`;
  }

  try {
    navigator.clipboard.writeText(texto).then(
      () => mostrarToast('Resumen copiado', 'success'),
      () => mostrarToast('No se pudo copiar', 'error')
    );
  } catch (e) {
    mostrarToast('No se pudo copiar', 'error');
  }
}

// ── Seguridad HTML ───────────────────────────────────────────

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── INICIALIZACIÓN ───────────────────────────────────────────

function inicializar() {
  const carga = cargar();
  aplicarTema(estado.meta.tema);
  vincularEventos();

  if (carga !== 'ok') {
    // Sin torneo activo: pantalla de selección de competición (D1/FR-001)
    mostrarPantalla('competicion');
    inicializarSeleccionCompeticion();
    if (carga === 'ilegible') ofrecerRecuperacion();
    return;
  }

  aplicarPaletaCompeticion(estado.competicion);
  irAFaseCorrecta();
  // Renderizar pantallas en background
  if (['fase_grupos', 'clasificados', 'eliminacion', 'finalizado'].includes(estado.fase)) {
    renderizarFaseGrupos();
    renderizarEliminacion();
  }
}


// ── EVENTOS ──────────────────────────────────────────────────

function vincularEventos() {

  // Tema toggle header
  document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTema);

  // Tema toggle config
  document.getElementById('btn-theme-config')?.addEventListener('click', toggleTema);

  // ── SETUP ──
  document.getElementById('btn-volver-competicion')?.addEventListener('click', volverASeleccionCompeticion);

  document.getElementById('btn-jugadores-menos')?.addEventListener('click', () => {
    cambiarNumJugadores(-1);
  });

  document.getElementById('btn-jugadores-mas')?.addEventListener('click', () => {
    cambiarNumJugadores(1);
  });

  document.getElementById('btn-confirmar-jugadores')?.addEventListener('click', confirmarJugadores);

  // Importar jugadores del registro (D4)
  document.getElementById('btn-importar-jugadores')?.addEventListener('click', abrirModalImportarJugadores);
  document.getElementById('btn-close-importar-jugadores')?.addEventListener('click', cerrarModalImportarJugadores);
  document.getElementById('btn-confirmar-import-jugadores')?.addEventListener('click', importarJugadoresSeleccionados);
  document.getElementById('modal-importar-jugadores')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-importar-jugadores')) cerrarModalImportarJugadores();
  });

  // Formato del torneo (FR-004/D3)
  document.getElementById('btn-formato-grupos-unico')?.addEventListener('click', () => seleccionarFormatoUI('grupos', 'unico'));
  document.getElementById('btn-formato-grupos-ida-vuelta')?.addEventListener('click', () => seleccionarFormatoUI('grupos', 'ida_vuelta'));
  document.getElementById('btn-formato-elim-unico')?.addEventListener('click', () => seleccionarFormatoUI('elim', 'unico'));
  document.getElementById('btn-formato-elim-ida-vuelta')?.addEventListener('click', () => seleccionarFormatoUI('elim', 'ida_vuelta'));
  document.getElementById('btn-formato-final-heredar')?.addEventListener('click', () => seleccionarFormatoUI('final', 'heredar'));
  document.getElementById('btn-formato-final-unico')?.addEventListener('click', () => seleccionarFormatoUI('final', 'unico'));
  document.getElementById('btn-formato-final-ida-vuelta')?.addEventListener('click', () => seleccionarFormatoUI('final', 'ida_vuelta'));
  document.getElementById('btn-formato-penales')?.addEventListener('click', () => {
    const btn = document.getElementById('btn-formato-penales');
    const activo = btn.getAttribute('aria-checked') === 'true';
    btn.setAttribute('aria-checked', activo ? 'false' : 'true');
  });

  document.getElementById('input-torneo-nombre')?.addEventListener('input', () => {
    document.getElementById('input-torneo-nombre').classList.remove('error');
  });

  // Logo
  document.getElementById('input-logo')?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const anterior = estado.meta.logo;
      estado.meta.logo = ev.target.result;
      if (!guardar()) {
        // Un logo que no entra impediría guardar todo lo demás
        estado.meta.logo = anterior;
        mostrarToast('La imagen es demasiado grande. Usa una más pequeña.', 'error');
        return;
      }
      mostrarPreviewLogo(ev.target.result);
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('btn-remove-logo')?.addEventListener('click', quitarLogo);

  // Importar JSON desde pantalla de setup (app recién abierta sin datos)
  document.getElementById('input-importar-setup')?.addEventListener('change', e => {
    importarJSON(e.target.files[0]);
    e.target.value = '';
  });

  // ── EQUIPOS ──
  document.getElementById('btn-modo-aleatorio')?.addEventListener('click', () => {
    _modoEquipos = 'aleatorio';
    document.getElementById('btn-modo-aleatorio').classList.add('active');
    document.getElementById('btn-modo-manual').classList.remove('active');
    renderizarAsignacionEquipos();
  });

  document.getElementById('btn-modo-manual')?.addEventListener('click', () => {
    _modoEquipos = 'manual';
    document.getElementById('btn-modo-manual').classList.add('active');
    document.getElementById('btn-modo-aleatorio').classList.remove('active');
    renderizarAsignacionEquipos();
  });

  document.getElementById('btn-confirmar-equipos')?.addEventListener('click', confirmarEquipos);
  document.getElementById('btn-back-setup')?.addEventListener('click', () => {
    estado.fase = 'setup';
    mostrarPantalla('setup');
    inicializarSetup();
  });

  document.getElementById('btn-add-equipo-extra')?.addEventListener('click', () => {
    const inp = document.getElementById('input-equipo-extra');
    const val = inp.value.trim().slice(0, 100);
    if (val) {
      _equiposExtra.push(val);
      inp.value = '';
      const lista = document.getElementById('equipos-extra-lista');
      const item = document.createElement('div');
      item.className = 'text-sm text-green-400 flex items-center gap-2';
      item.innerHTML = `<i class="fa-solid fa-check text-xs"></i>${escHtml(val)}`;
      lista.appendChild(item);
      renderizarAsignacionEquipos();
    }
  });

  // ── GRUPOS CONFIG ──
  document.getElementById('btn-grupos-menos')?.addEventListener('click', () => {
    cambiarNumGrupos(-1);
  });

  document.getElementById('btn-grupos-mas')?.addEventListener('click', () => {
    cambiarNumGrupos(1);
  });

  document.getElementById('btn-modo-sorteo')?.addEventListener('click', () => elegirModoGrupos('sorteo'));
  document.getElementById('btn-modo-manual-grupos')?.addEventListener('click', () => elegirModoGrupos('manual'));

  document.getElementById('btn-back-equipos')?.addEventListener('click', () => {
    estado.fase = 'equipos';
    mostrarPantalla('equipos');
    inicializarEquipos();
  });

  // ── MODAL SORTEO ──
  document.getElementById('btn-sorteo-cancelar')?.addEventListener('click', () => {
    detenerSorteo();
    cerrarModalConAnimacion('modal-sorteo');
  });

  document.getElementById('modal-sorteo')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-sorteo')) {
      detenerSorteo();
      cerrarModalConAnimacion('modal-sorteo');
    }
  });

  // ── MODAL RESULTADO ──
  document.getElementById('btn-close-resultado')?.addEventListener('click', cerrarModalResultado);

  document.getElementById('modal-resultado')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-resultado')) cerrarModalResultado();
  });

  document.getElementById('btn-guardar-resultado')?.addEventListener('click', guardarResultado);

  // Penales
  document.querySelectorAll('.penal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.penal-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // FR-004a: alternar entre penales y definición manual dentro del mismo modal
  document.getElementById('btn-desempate-alternar')?.addEventListener('click', () => {
    _desempateModoManual = !_desempateModoManual;
    document.querySelectorAll('.penal-btn').forEach(b => b.classList.remove('active'));
    actualizarSeccionDesempate();
  });

  // Mostrar/ocultar sección de desempate (penales o manual) al cambiar goles
  ['input-goles-local', 'input-goles-visitante'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', actualizarSeccionDesempate);
  });

  // ── SORTEAR EQUIPOS ──
  document.getElementById('btn-sortear-equipos')?.addEventListener('click', () => {
    mostrarAnimacionSorteoEquipos();
  });

  document.getElementById('btn-sorteo-eq-confirmar')?.addEventListener('click', () => {
    // Aplicar equipos sorteados a los jugadores
    if (_equiposTempSorteados) {
      estado.jugadores.forEach((j, i) => {
        j.equipo = _equiposTempSorteados[i] || `Equipo ${i + 1}`;
      });
      _equiposTempSorteados = null;
    }
    cerrarModalConAnimacion('modal-sorteo-equipos');
    renderizarAsignacionEquipos();
    avisarSiGuardado(guardar(), 'Equipos asignados. Confirma para continuar.');
  });

  document.getElementById('btn-sorteo-eq-cancelar')?.addEventListener('click', () => {
    detenerSorteo();
    cerrarModalConAnimacion('modal-sorteo-equipos');
    _equiposTempSorteados = null;
  });

  document.getElementById('modal-sorteo-equipos')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-sorteo-equipos')) {
      detenerSorteo();
      cerrarModalConAnimacion('modal-sorteo-equipos');
      _equiposTempSorteados = null;
    }
  });

  // ── CLASIFICADOS ──
  document.querySelectorAll('.btn-clasificados-num').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-clasificados-num').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const n = btn.dataset.n;
      const total = estado.jugadores.length;
      if (n === 'all') {
        seleccionarTopN(total);
      } else {
        const num = Math.min(parseInt(n), total);
        seleccionarTopN(num);
      }
    });
  });

  document.getElementById('btn-armar-cruces')?.addEventListener('click', renderizarCruces);

  document.getElementById('btn-confirmar-clasificados')?.addEventListener('click', confirmarClasificados);

  // ── NAV TABS ──
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const t = tab.dataset.tab;
      actualizarNavTab(t);
      if (t === 'dashboard') { mostrarPantalla('dashboard'); renderizarDashboard(); }
      else if (t === 'fase-grupos') {
        if (['fase_grupos', 'clasificados', 'eliminacion', 'finalizado'].includes(estado.fase)) {
          mostrarPantalla('fase-grupos');
          renderizarFaseGrupos();
        } else {
          mostrarToast('La fase de grupos aún no ha comenzado', 'error');
        }
      }
      else if (t === 'eliminacion') {
        if (['eliminacion', 'finalizado'].includes(estado.fase)) {
          mostrarPantalla('eliminacion');
          renderizarEliminacion();
        } else if (estado.fase === 'clasificados') {
          mostrarPantalla('clasificados');
          renderizarClasificados();
        } else {
          mostrarToast('La fase eliminatoria aún no ha comenzado', 'error');
        }
      }
      else if (t === 'config') { mostrarPantalla('config'); actualizarHeader(); }
    });
  });

  // ── CONFIG ──
  document.getElementById('btn-exportar')?.addEventListener('click', exportarJSON);

  document.getElementById('input-importar')?.addEventListener('change', e => {
    importarJSON(e.target.files[0]);
    e.target.value = '';
  });

  document.getElementById('btn-compartir')?.addEventListener('click', copiarResumen);

  // Administración del registro de jugadores (spec 005)
  document.getElementById('btn-admin-registro')?.addEventListener('click', abrirModalAdminRegistro);
  document.getElementById('btn-close-admin-registro')?.addEventListener('click', cerrarModalAdminRegistro);
  document.getElementById('modal-admin-registro')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-admin-registro')) cerrarModalAdminRegistro();
  });

  document.getElementById('btn-reiniciar')?.addEventListener('click', abrirModalReiniciar);

  // ── MODAL REINICIAR (spec 006) ──
  // Exportar dispara la descarga sin cerrar el modal ni tocar el borrado —
  // acción independiente de Cancelar/Confirmar.
  document.getElementById('btn-reiniciar-exportar')?.addEventListener('click', exportarJSON);
  document.getElementById('btn-reiniciar-cancelar')?.addEventListener('click', cerrarModalReiniciar);
  document.getElementById('modal-reiniciar')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-reiniciar')) cerrarModalReiniciar();
  });
  document.getElementById('btn-reiniciar-confirmar')?.addEventListener('click', () => {
    limpiarStorage();
    // D1: reiniciar lleva a la selección de competición, no directo al setup.
    location.reload();
  });

  // ── MODAL OPCIONES (spec 008) ──
  document.addEventListener('keydown', tecladoOpciones);
  document.getElementById('modal-opciones')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-opciones')) cancelarOpciones();
  });

  // ── MODAL CONFIRM ──
  document.getElementById('btn-confirm-cancel')?.addEventListener('click', () => {
    cerrarModalConAnimacion('modal-confirm');
    _confirmCallback = null;
  });

  document.getElementById('btn-confirm-ok')?.addEventListener('click', () => {
    cerrarModalConAnimacion('modal-confirm');
    if (_confirmCallback) { _confirmCallback(); _confirmCallback = null; }
  });

  document.getElementById('modal-confirm')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-confirm')) {
      cerrarModalConAnimacion('modal-confirm');
      _confirmCallback = null;
    }
  });
}

// ── ARRANQUE ─────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', inicializar);

// ── SERVICE WORKER (offline) ──────────────────────────────────
// Solo bajo http(s): file:// debe seguir funcionando exactamente igual, sin intentos de
// registro ni errores en consola (CLAUDE.md Principio I).

if ((location.protocol === 'http:' || location.protocol === 'https:') && 'serviceWorker' in navigator) {
  let actualizando = false;
  const aviso = document.getElementById('aviso-version');

  const ofrecerActualizacion = trabajador => {
    aviso.classList.remove('hidden');
    document.getElementById('btn-actualizar-version').onclick = () => {
      actualizando = true;
      trabajador.postMessage({ type: 'SKIP_WAITING' });
    };
  };
  document.getElementById('btn-posponer-version').addEventListener('click', () => aviso.classList.add('hidden'));

  // Solo se recarga si la persona lo pidió: nunca en medio de un partido
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (actualizando) location.reload();
  });

  navigator.serviceWorker.register('./sw.js').then(registro => {
    if (registro.waiting && navigator.serviceWorker.controller) ofrecerActualizacion(registro.waiting);
    registro.addEventListener('updatefound', () => {
      const nuevo = registro.installing;
      nuevo?.addEventListener('statechange', () => {
        if (nuevo.state === 'installed' && navigator.serviceWorker.controller) ofrecerActualizacion(nuevo);
      });
    });
    // Una app instalada puede pasar días sin cerrarse: se revisa al volver a ella
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registro.update().catch(() => {});
    });
  }).catch(() => { /* sin service worker la app funciona igual, pero no sin conexión */ });
}
