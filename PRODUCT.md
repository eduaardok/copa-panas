# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Usuario primario: el organizador de un torneo de fútbol entre amigos —
la única persona que interactúa con la app durante el torneo en vivo:
registra resultados, avanza el bracket, gestiona el estado del torneo
desde el celular (a veces en cancha, entre partidos) o desde una
computadora al planear.

Copa Panas es un producto genérico: no asume un grupo de amigos
específico ni conocimiento previo del organizador. Cualquier grupo debe
poder abrir la app y armar su torneo sin fricción.

Los demás jugadores son usuarios secundarios: siguen el torneo. En la
versión pública abren un enlace que se actualiza solo. En la app actual
se enteran en persona o cargando el archivo que les envíe el organizador.

## Product Purpose

Gestionar un torneo de fútbol entre amigos de principio a fin, desde
registrar jugadores hasta coronar un campeón, gratis, sin cuentas y sin
depender de la señal. Éxito significa que el organizador puede armar,
correr y cerrar un torneo completo desde un solo dispositivo.

## Positioning

Resuelve todo el ciclo de un torneo amateur: sorteo de equipos,
calendario, tabla con desempates, eliminación directa, penales y campeón.
No pide cuenta y guarda los datos en el dispositivo.

Hay dos versiones en el mismo repositorio:

- **App actual**: HTML, CSS y JavaScript sin compilar, en la raíz. Un
  torneo a la vez, Mundial o Champions, y se comparte con un archivo. Solo
  recibe correcciones y mejoras de aspecto.
- **Versión pública**: Svelte 5 y TypeScript, en `publica/`. Varios
  torneos, plantillas editables, liga, grupos o eliminación, y enlaces
  para seguir o editar. Aquí va toda función nueva.

## Operating Context

- Se usa sobre todo desde el celular y en vivo, anotando partido a
  partido. También desde computadora, al planear.
- Funciona sin conexión después de la primera carga, en las dos versiones.
- La app actual debe abrir también con doble clic en `index.html`
  (`file://`) y desde GitHub Pages.
- La versión pública necesita HTTP(S). Solo usa un servidor al compartir
  un torneo.

## Capabilities and Constraints

- El motor de torneo (calendario, posiciones, desempates y eliminación)
  no conoce nombres de competición, colores ni listas de equipos. Es una
  regla estricta, no de estilo.
- El formato es configuración del torneo: partido único o ida y vuelta en
  grupos, eliminación y final, y penales en caso de empate. Cada
  competición sugiere valores que el organizador puede cambiar.
- Los equipos se asignan igual en todas las competiciones: por sorteo o a
  mano. Solo cambian la lista de equipos y los textos.
- Los jugadores se pueden reutilizar entre torneos desde un registro
  guardado en el dispositivo, aparte del torneo.
- Ninguna acción borra datos sin confirmar ni deja un torneo incoherente.
- Interfaz y código en español.
- Navegadores: Chrome para Android, Safari para iOS 15 o posterior y
  navegadores de escritorio modernos (Chrome, Safari, Firefox, Edge).

## Brand Commitments

- El nombre es Copa Panas. Nació como "Torneo Amigos FC 26".
- Cero emojis en toda la interfaz. Los iconos son SVG propios, macizos e
  inclinados como el logo.
- Identidad "Camiseta" (spec 016): amarillo `#fac21e` y negro `#0c0c0c`, cortes
  de 10 grados y letra Saira. Los colores de cada competición son un acento.
  Ver `publica/DESIGN.md`.

## Evidence on Hand

No hay testimonios, datos de uso real, ni assets de marca más allá de
lo ya presente en el código (paleta, logo de setup personalizable por
el usuario). No se debe inventar evidencia, benchmarks ni citas de
usuarios en trabajo futuro de diseño.

## Product Principles

- Toda diferencia entre competiciones es configuración, nunca una rama de
  código con el nombre de una de ellas.
- El celular es la prioridad, porque el uso real ocurre en vivo. La
  pantalla grande aprovecha el espacio (tabla y partidos a la vez,
  navegación arriba) sin empeorar el celular.
- Cada funcionalidad nace como una especificación en `specs/` antes de
  escribir código.
- Primero local: el torneo vive en el dispositivo y el servidor es
  opcional.
- Cada dependencia nueva se justifica; por defecto no se agrega.

## Accessibility & Inclusion

- Texto con contraste de al menos 4,5:1 y bordes de controles de 3:1, en
  los dos temas.
- Controles de al menos 44 px y campos con letra de 16 px o más, para que
  Safari no haga zoom solo.
- El zoom del navegador no se bloquea y nada depende solo de `hover` ni
  solo del color.
- Todo debe poder hacerse con teclado, con el foco visible. La excepción
  pendiente está en `KNOWN_ISSUES.md`.
- Con movimiento reducido, los elementos aparecen sin desplazarse.
