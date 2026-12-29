# Copa Panas — CLAUDE.md

## Qué es esto ahora

**Copa Panas** es una app para organizar torneos entre amigos. Nació como
"Torneo Amigos FC 26" y está pasando a ser un producto público, gratuito
y personalizable. Conviven dos versiones:

- **App actual (v1 en la constitución)**: `index.html`, `styles.css`,
  `app.js`, `motor.js`, `competiciones.js` y `sw.js` en la raíz. Solo
  recibe correcciones de fallos que dañan torneos o pierden datos, sin
  funciones nuevas.
- **Versión pública**: en `publica/` (specs 009 a 014). Local primero, con
  varios torneos por dispositivo y enlaces para compartir. Aquí va toda
  función nueva. Comandos y despliegue en `publica/README.md`.

Antes de tocar código, identifica a cuál de las dos pertenece la tarea.
El alcance exacto está en "Transición de v1 a la versión pública" de la
constitución. Los specs 001 a 007 llaman "v2" a la app actual.

Este archivo es el punto de entrada que Claude Code lee al inicio de
cada sesión. Para las reglas de arquitectura no negociables y las
decisiones de diseño ya cerradas, la fuente de verdad es
**`.specify/memory/constitution.md`** — este documento no la repite
en detalle, la referencia.

---

## Metodología de trabajo: Spec-Driven Development (Spec Kit)

Este proyecto usa GitHub Spec Kit. El flujo de trabajo es:

```
/speckit-constitution   → ya corrido. Ver .specify/memory/constitution.md
/speckit-specify        → define QUÉ se construye (objetivo, criterios de aceptación)
/speckit-clarify         → resuelve ambigüedades antes de planear
/speckit-plan            → arquitectura técnica de la feature
/speckit-tasks           → desglosa el plan en tareas ejecutables
/speckit-analyze         → verifica consistencia contra la constitución (solo lectura)
/speckit-implement       → ejecuta las tareas
```

Reglas para Claude Code en este proyecto:
- **No se implementa nada sin spec previa.** Si se te pide una feature
  sin que exista un spec en `specs/`, el primer paso es generarlo, no
  escribir código directamente.
- **La constitución tiene precedencia.** Si un spec o plan entra en
  conflicto con `.specify/memory/constitution.md`, se señala el
  conflicto explícitamente — no se resuelve en silencio ni a favor de
  lo más fácil de implementar.
- Los specs viven en `specs/NNN-nombre-feature/` (spec.md, plan.md,
  tasks.md), numerados secuencialmente.
- Antes de dar una tarea por terminada, se corre `/speckit-analyze`
  contra la constitución.

---

## Stack técnico

### App actual
- HTML, CSS y JavaScript ES6+ sin compilación. Debe seguir abriendo con
  `file://` y desde GitHub Pages.
- Tailwind, Font Awesome y Google Fonts (Bebas Neue e Inter) vía CDN.
- Persistencia en `localStorage`: `torneo_data` y `jugadores_conocidos`.
- Las pruebas del motor pueden usar Node, pero la app servida no depende
  de Node.
- Si cambia un archivo que se guarda para uso sin conexión, hay que subir
  `CACHE_NAME` en `sw.js`; si no, la actualización no llega.

### Versión pública (constitución, D6 y D7)
- Svelte 5, TypeScript y Vite. Node solo para desarrollo, pruebas,
  compilación y despliegue.
- El motor es TypeScript puro: no importa Svelte, almacenamiento ni red.
- Estilos, fuentes e iconos se sirven desde la propia app, sin CDN.
- Requiere HTTP(S); no se garantiza `file://`.
- Nube opcional para compartir. Punto de partida: Cloudflare Workers con
  D1, por confirmar en el plan de esa spec.

---

## Responsive: mobile-first, pero PC también importa

La app debe verse igual de cuidada en pantallas grandes sin dejar de ser
excelente en el celular. Aplica a las dos versiones.

Reglas concretas:
- **Mobile sigue siendo la prioridad de diseño** — la mayoría de las
  partidas se van a registrar desde el celular, en vivo, durante el
  torneo. Ningún ajuste de desktop puede degradar la experiencia
  mobile actual (touch targets ≥44px, `dvh` en vez de `vh`, sin zoom
  automático de Safari, etc. — ver sección de estándares de código).
- **Desktop no es "mobile estirado".** No basta con centrar el layout
  mobile en una columna angosta dentro de una pantalla grande. Los
  componentes que tienen sentido reflow en desktop deben aprovechar el
  espacio (ej. tabla de posiciones y bracket pueden mostrarse con más
  contexto simultáneo, la navegación inferior fija de mobile no tiene
  por qué mantenerse igual en pantallas anchas).
- Definir breakpoints concretos (mobile / tablet / desktop) es tarea
  del spec/plan de rediseño visual, no de este documento — pero
  cualquier plan de UI debe incluir explícitamente el comportamiento
  en al menos esos tres anchos, no solo mobile.
- Esto debe reflejarse en las respuestas de `/impeccable init`
  (plataforma: web, adaptive — no "mobile-only") y respetarse en
  cualquier pase de `/impeccable polish` o `/impeccable audit`.

---

## Diseño visual

- La app actual sigue `DESIGN.md`. La versión pública sigue
  `publica/DESIGN.md` (spec 015). Cambiar cualquiera requiere una spec.
- **Paletas**: son datos de cada plantilla y el usuario puede editarlas.
  Punto de partida para selecciones: negro `#07090f`, rojo `#e0182d`,
  azul `#0052c8`, verde `#00a64e`, dorado `#c9a84c`. Para clubes:
  negro, plata y azul.
- Los colores que elija el usuario no pueden volver ilegible el texto.
- **Nombres**: las plantillas de la versión pública traen nombres
  genéricos ("Copa de selecciones", "Copa de clubes"), sin marcas de
  terceros. El usuario puede renombrarlas para su uso y conservan su
  formato, reglas, equipos y colores (D10).
- Toda animación e interacción debe respetar el Principio VI de la
  constitución: propósito claro, `transform`/`opacity` antes que
  layout, `prefers-reduced-motion`, coherencia entre pantallas y entre
  competiciones. Esto se ejecuta con las skills `impeccable` y
  `emil-design-eng` instaladas en el proyecto — no se reinventan
  reglas de motion por fuera de ellas.
- **Cero emojis** en cualquier parte de la interfaz — navegación,
  tablas, botones, mensajes, pantalla de campeón. Iconos e
  ilustraciones en SVG. La app actual conserva además los iconos de
  Font Awesome que ya usa.

---

## Estándares de código

- Comentarios en español, funciones pequeñas con nombres descriptivos
  en español (`calcularPosiciones`, `generarCalendario`, etc.) — este
  estándar aplica a las dos versiones.
- Toda dependencia nueva se justifica en el plan correspondiente. A la
  app actual no se le suman dependencias.
- No usar `eval()`, no usar `document.write()`.
- Manejar errores con `try/catch` donde haya riesgo real (parsing
  JSON, localStorage lleno, etc.).
- El motor de torneo (cálculo de posiciones, generación de calendario,
  avance de bracket) no debe importar ni referenciar constantes
  específicas de competición — ver Principio II de la constitución.
  Esto es una regla dura, no una preferencia de estilo.
- Toda regla del motor lleva prueba automática, y todo fallo corregido
  suma la prueba que lo reproduce.
- Archivos importados, enlaces y datos guardados se validan antes de
  reemplazar el estado. Ningún texto **ni identificador** externo se
  inserta como HTML sin escapar (Principio VII).
- Ninguna acción deja un torneo incoherente ni borra datos sin confirmar
  (Principio V).

### Compatibilidad mobile (se mantiene, ahora junto a desktop)
- Evitar `vh` en iOS (usar `dvh` o JS para altura real).
- No usar `hover` como única indicación de estado (iOS no tiene hover;
  además ahora hay que pensar en el estado hover real de desktop, que
  sí debe usarse ahí donde aporte).
- Touch events y scroll nativo sin bloqueos.
- No bloquear el zoom del navegador y permitir completar toda acción con
  teclado (Principio VI).
- Inputs con `font-size: 16px` mínimo para evitar zoom automático de
  Safari.
- Todos los modales/popups se cierran con botón X y tocando/clickeando
  fuera del área — en desktop esto debe funcionar igual con mouse.
- **Excepción puntual de compatibilidad (`color-mix()`, spec 002 FR-010)**:
  en Safari/iOS < 16.2 los efectos translúcidos/glow derivados de paleta
  (fondos translúcidos, sombras, glow — ej. el brillo de la pantalla de
  campeón) se degradan porque esas versiones no soportan `color-mix()`;
  la propiedad puntual cae a su valor inicial/heredado, sin color
  incorrecto ni layout roto. Es una excepción acotada a ese efecto visual,
  no una baja del baseline de iOS 15+ de más abajo — el resto de la app
  (colores sólidos, layout, funcionalidad) sigue soportando iOS 15+ sin
  excepción. Ver `specs/002-champions-league/contracts/derived-tones-contract.md`.

---

## Deploy

- **App actual**: GitHub Pages, en `https://eduaardok.github.io/copa-panas/`.
  `index.html` en la raíz, rutas siempre relativas y CDN por HTTPS.
- **Versión pública**: se define en su plan. La app actual no se retira
  hasta que la nueva cubra todo su flujo, incluido el uso sin conexión.
- Los torneos guardados no pasan solos de un dominio a otro. La versión
  pública debe importar los archivos exportados desde la app actual.

---

## Notas importantes

- La app no fuerza estructuras de grupos ni de eliminación: el usuario
  tiene la última palabra, dentro del formato configurado (D3).
- Se admite cualquier número de participantes dentro del límite, par o
  impar. Los cuadros incompletos se resuelven con pases directos (D9).
- Corregir un resultado que cambia quién avanza avisa, pide confirmación
  y borra solo los resultados posteriores afectados (D8).
- Sin torneos guardados, la app actual abre la selección de competición y
  mantiene un único torneo activo. La versión pública permite varios (D1).
- Debe funcionar en Chrome para Android, Safari para iPhone (iOS 15+) y
  navegadores de escritorio modernos (Chrome, Safari, Firefox, Edge).
