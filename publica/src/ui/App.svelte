<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { textoSobre, variablesDeEstilo, type Tema } from '../datos/colores';
  import type { Estilo } from '../datos/esquema';
  import { PLANTILLAS_INCLUIDAS } from '../datos/plantillas';
  import { usaCuadro, usaGrupos } from '../datos/torneo';
  import { aviso, buscar, datos, iniciar, pregunta, quitarAviso, sincronizarTorneo } from './estado.svelte';
  import { ruta } from './ruta.svelte';
  import Campeon from './piezas/Campeon.svelte';
  import Dialogo from './piezas/Dialogo.svelte';
  import Icono, { type NombreIcono } from './piezas/Icono.svelte';
  import AbrirEdicion from './pantallas/AbrirEdicion.svelte';
  import Ajustes from './pantallas/Ajustes.svelte';
  import AjustesTorneo from './pantallas/AjustesTorneo.svelte';
  import EditarPlantilla from './pantallas/EditarPlantilla.svelte';
  import ElegirPlantilla from './pantallas/ElegirPlantilla.svelte';
  import Grupos from './pantallas/Grupos.svelte';
  import Inicio from './pantallas/Inicio.svelte';
  import Llave from './pantallas/Llave.svelte';
  import Plantillas from './pantallas/Plantillas.svelte';
  import Preparacion from './pantallas/Preparacion.svelte';
  import Privacidad from './pantallas/Privacidad.svelte';
  import Ver from './pantallas/Ver.svelte';

  const p = $derived(ruta.partes);
  const pantalla = $derived(p[0] ?? 'inicio');
  const registro = $derived(pantalla === 'torneo' ? buscar(p[1] ?? '') : undefined);
  const t = $derived(registro?.torneo);
  const plantilla = $derived(pantalla === 'plantilla' ? datos.plantillas.find(x => x.id === p[1]) : undefined);
  const vista = $derived.by(() => {
    if (!t) return '';
    if (p[2] === 'ajustes') return 'ajustes';
    if (p[2] === 'llave' && usaCuadro(t.config)) return 'llave';
    if (p[2] === 'grupos' && usaGrupos(t.config)) return 'grupos';
    return usaCuadro(t.config) && ['clasificados', 'eliminacion', 'finalizado'].includes(t.fase) ? 'llave' : 'grupos';
  });

  // ── Tema y colores ──
  const oscuroSistema = matchMedia('(prefers-color-scheme: dark)');
  let sistema = $state<Tema>(oscuroSistema.matches ? 'oscuro' : 'claro');
  let estiloVisto = $state.raw<Estilo | null>(null);
  const tema = $derived<Tema>(datos.ajustes.tema === 'sistema' ? sistema : datos.ajustes.tema);
  const estilo = $derived(t?.estilo ?? (pantalla === 'ver' ? estiloVisto : null) ?? PLANTILLAS_INCLUIDAS[0]!.estilo);
  $effect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = tema;
    for (const [k, v] of Object.entries(variablesDeEstilo(estilo, tema))) raiz.style.setProperty(k, v);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', estilo.primario);
  });

  // ── Título y foco al cambiar de pantalla ──
  let principal: HTMLElement;
  let primera = true;
  $effect(() => {
    void p;
    if (primera) { primera = false; return; }
    void tick().then(() => principal.focus({ preventScroll: true }));
  });
  const TITULOS: Record<string, string> = { nuevo: 'Nuevo torneo', plantillas: 'Plantillas', plantilla: 'Editar plantilla', ajustes: 'Ajustes', privacidad: 'Privacidad', ver: 'Seguir torneo', editar: 'Abrir torneo' };
  const VISTAS: Record<string, string> = { grupos: 'Partidos', llave: 'Llave', ajustes: 'Ajustes' };
  $effect(() => {
    const donde = t ? [t.fase === 'preparacion' ? 'Preparar' : VISTAS[vista], t.nombre || 'Sin nombre'] : [TITULOS[pantalla] ?? 'Mis torneos'];
    document.title = [...donde, 'Copa Panas'].join(' · ');
  });

  // ── Torneo compartido abierto: se consulta cada 15 s mientras se ve ──
  const idCompartido = $derived(registro?.nube ? registro.torneo.id : null);
  $effect(() => {
    const id = idCompartido;
    if (!id) return;
    const pedir = () => { if (document.visibilityState === 'visible') void sincronizarTorneo(id); };
    pedir();
    const reloj = setInterval(pedir, 15000);
    return () => clearInterval(reloj);
  });

  // ── Versión nueva ──
  let espera = $state.raw<ServiceWorker | null>(null);
  let actualizando = false;
  function vigilarVersion() {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (actualizando) location.reload(); });
    navigator.serviceWorker.register('/sw.js').then(reg => {
      const ver = (s: ServiceWorker | null) => { if (s && navigator.serviceWorker.controller) espera = s; };
      ver(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nuevo = reg.installing;
        nuevo?.addEventListener('statechange', () => { if (nuevo.state === 'installed') ver(nuevo); });
      });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => { /* la app funciona igual, pero no sin conexión */ });
  }
  onMount(() => {
    const cambio = (e: MediaQueryListEvent) => { sistema = e.matches ? 'oscuro' : 'claro'; };
    oscuroSistema.addEventListener('change', cambio);
    vigilarVersion();
    const parar = iniciar();
    return () => { parar(); oscuroSistema.removeEventListener('change', cambio); };
  });

  interface Enlace { a: string; texto: string; icono: NombreIcono; activo: boolean }
  const enlaces = $derived.by((): Enlace[] => {
    if (pantalla === 'ver' || pantalla === 'editar' || t?.fase === 'preparacion') return [];
    if (t) return [
      ...(usaGrupos(t.config) ? [{ a: `/torneo/${t.id}/grupos`, texto: 'Partidos', icono: 'cancha' as const, activo: vista === 'grupos' }] : []),
      ...(usaCuadro(t.config) ? [{ a: `/torneo/${t.id}/llave`, texto: 'Llave', icono: 'llave' as const, activo: vista === 'llave' }] : []),
      { a: `/torneo/${t.id}/ajustes`, texto: 'Ajustes', icono: 'ajustes', activo: vista === 'ajustes' }
    ];
    return [
      { a: '/', texto: 'Mis torneos', icono: 'copa', activo: ['inicio', 'nuevo'].includes(pantalla) },
      { a: '/plantillas', texto: 'Plantillas', icono: 'plantilla', activo: pantalla.startsWith('plantilla') },
      { a: '/ajustes', texto: 'Ajustes', icono: 'ajustes', activo: ['ajustes', 'privacidad'].includes(pantalla) }
    ];
  });
  const marca = $derived(`/marca/copa-panas-${textoSobre(estilo.primario) === '#ffffff' ? 'dark' : 'light'}.webp`);
</script>
{#snippet navegacion()}
  {#if enlaces.length}<nav class="barra" aria-label="Principal">{#each enlaces as e (e.a)}<a href="#{e.a}" aria-current={e.activo ? 'page' : undefined}><Icono nombre={e.icono} />{e.texto}</a>{/each}</nav>{/if}
{/snippet}
<header class="cabecera"><div class="dentro">
  {#if t}
    <a class="boton icono simple" href="#/" aria-label="Volver a mis torneos"><Icono nombre="atras" /></a>
    {#if t.estilo.logo}<img class="logo" src={t.estilo.logo} alt="" />{/if}
    <strong class="marcador corta titulo">{t.nombre || 'Sin nombre'}</strong>
  {:else}<a class="casa" href="#/" aria-label="Copa Panas, ir al inicio"><img class="marca" src={marca} alt="Copa Panas" width="69" height="36" /></a>{/if}
  <div class="nav-ancha">{@render navegacion()}</div>
</div></header>
<main bind:this={principal} tabindex="-1">
  {#if pantalla === 'torneo'}
    {#if registro && t}
      {#key t.id}
        {#if t.fase === 'preparacion'}<h1 class="oculto-visual">Preparar torneo</h1><Preparacion {t} />
        {:else}
          <h1 class="oculto-visual">{t.nombre}</h1>
          {#if vista === (usaCuadro(t.config) ? 'llave' : 'grupos')}<Campeon {t} />{/if}
          {#if vista === 'grupos'}<Grupos {t} />{:else if vista === 'llave'}<Llave {t} />{:else}<AjustesTorneo r={registro} />{/if}
        {/if}
      {/key}
    {:else}<div class="pila angosto"><h1>Ese torneo no está aquí</h1><p>Puede que se haya borrado o que esté en otro dispositivo.</p><a class="boton primario" href="#/">Ir a mis torneos</a></div>{/if}
  {:else if pantalla === 'nuevo'}<div class="pila"><h1 class="marcador">Nuevo torneo</h1><ElegirPlantilla /></div>
  {:else if pantalla === 'plantillas'}<Plantillas />
  {:else if plantilla}{#key plantilla.id}<EditarPlantilla {plantilla} />{/key}
  {:else if pantalla === 'ajustes'}<Ajustes />
  {:else if pantalla === 'privacidad'}<Privacidad />
  {:else if pantalla === 'ver' && p[1]}{#key p[1]}<Ver idPublico={p[1]} alCargar={e => { estiloVisto = e; }} />{/key}
  {:else if pantalla === 'editar' && p[1] && p[2]}{#key p[2]}<AbrirEdicion idPublico={p[1]} secreto={p[2]} />{/key}
  {:else}<Inicio />{/if}
</main>
<div class="nav-angosta">{@render navegacion()}</div>
{#if espera}
  <div class="version tarjeta" role="status"><p>Hay una versión nueva.</p><div class="fila">
    <button class="boton crece" type="button" onclick={() => { espera = null; }}>Después</button>
    <button class="boton primario crece" type="button" onclick={() => { actualizando = true; espera?.postMessage('actualizar'); }}>Actualizar</button></div></div>
{/if}
{#if pregunta.actual}
  {const q = $derived(pregunta.actual)}
  {#key q}
    <Dialogo titulo={q.titulo} cerrar={() => q.responder(null)}>
      <div class="pila"><p>{q.mensaje}</p>
        {#if q.lista?.length}<ul class="afectados">{#each q.lista as x}<li>{x}</li>{/each}</ul>{/if}
        <div class="pila-s">{#each q.opciones as o (o.valor)}<button class="boton ancho {o.clase ?? ''}" type="button" onclick={() => q.responder(o.valor)}>{#if o.icono}<Icono nombre={o.icono} tam={20} />{/if}{o.texto}</button>{/each}
          <button class="boton simple ancho" type="button" data-foco onclick={() => q.responder(null)}>{q.cancelar ?? 'Cancelar'}</button></div></div>
    </Dialogo>
  {/key}
{/if}
<div aria-live="polite">{#if aviso.actual}{#key aviso.actual.id}<div class="toast {aviso.actual.tipo}">{#if aviso.actual.tipo === 'bien'}<Icono nombre="bien" tam={20} trazo={3} />{/if}<span>{aviso.actual.texto}</span>{#if aviso.actual.accion}{const a = $derived(aviso.actual.accion)}<button type="button" onclick={() => { const { hacer } = a; quitarAviso(); hacer(); }}>{a.texto}</button>{/if}</div>{/key}{/if}</div>
<style>
  .titulo { font-size: var(--t-nombre); min-width: 0; padding-top: 3px; } .nav-ancha { display: none; }
  .afectados { padding: 12px 16px; border-radius: 12px; background: var(--elevado); max-height: 32vh; overflow-y: auto; line-height: 1.8; }
  .version { position: fixed; z-index: 30; left: 16px; right: 16px; bottom: calc(84px + env(safe-area-inset-bottom, 0px)); display: grid; gap: 12px; background: var(--elevado); }
  @media (min-width: 1024px) { .nav-ancha { display: block; margin-left: auto; } .nav-angosta { display: none; } .version { left: auto; right: 24px; bottom: 24px; width: 360px; } }
</style>
