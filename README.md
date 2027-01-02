<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/branding/wordmark-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="./assets/branding/wordmark-light.png">
  <img alt="Copa Panas" src="./assets/branding/wordmark-light.png" width="360">
</picture>

**Torneos de fútbol entre amigos, de principio a fin.**
Gratis, sin cuenta, instalable como app y con uso sin conexión una vez cargada.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Font Awesome](https://img.shields.io/badge/Font_Awesome-528DD7?style=for-the-badge&logo=font-awesome&logoColor=white)

![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=for-the-badge&logo=github&logoColor=white)
![PWA Offline](https://img.shields.io/badge/PWA-Offline_Ready-fac21e?style=for-the-badge&logo=pwa&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![localStorage](https://img.shields.io/badge/Storage-localStorage-0052c8?style=for-the-badge&logo=databricks&logoColor=white)
![Spec Driven](https://img.shields.io/badge/Dev-Spec--Driven-00a64e?style=for-the-badge&logo=githubactions&logoColor=white)

[Ver demo en vivo](https://eduaardok.github.io/copa-panas/) &nbsp;·&nbsp;
[Reportar un bug](https://github.com/eduaardok/copa-panas/issues)

</div>

---

## Qué es Copa Panas

Nació como **Torneo Amigos FC 26**, una app fija para el Mundial 2026. Hoy es
**Copa Panas**: multi-competición desde el arranque — eliges **Mundial 2026**
o **Champions League** en una pantalla inicial — con el mismo motor de torneo
por debajo, desacoplado de tema y formato.

El repositorio tiene [dos versiones](#dos-versiones-en-este-repositorio): la app actual,
que funciona sin servidor, y la versión pública, que usa uno solo para compartir
torneos con un enlace.

La app actual gestiona el ciclo completo de un torneo amateur, desde el celular del
organizador y en la cancha:

- **Selección de competición** — Mundial 2026 o Champions League, cada una con
  su propio pool de equipos, paleta y formato sugerido
- **Setup** — nombre del torneo, logo personalizado, registro de jugadores con
  validación en tiempo real (duplicados marcados al instante)
- **Sorteo de equipos** — animación de bombo que revela el equipo/club de cada
  jugador, o asignación manual
- **Fase de grupos** — calendario round-robin (partido único o ida/vuelta),
  tabla de posiciones con desempate completo (pts → DG → GF → resultado
  directo)
- **Clasificados** — selección personalizada con checkboxes y atajos (Top 4,
  Top 8, Top 16)
- **Eliminación directa** — bracket visual por rondas con nombres correctos
  en todo momento, penales en caso de empate, avance automático de ganadores
- **Campeón** — pantalla especial con el trofeo y los colores de la competición
- **Dashboard** — vista general del torneo desde cualquier punto
- **Exportar / Importar JSON** — comparte el estado del torneo o haz un respaldo
- **Funciona sin conexión** — instala la app y sigue registrando resultados
  aunque se corte la señal en la cancha

<div align="center">
<img src="./assets/readme/screenshots/01-seleccion-competicion.png" width="220" alt="Pantalla de selección de competición">
&nbsp;&nbsp;
<img src="./assets/readme/screenshots/02-fase-grupos.png" width="220" alt="Fase de grupos con tabla de posiciones">
&nbsp;&nbsp;
<img src="./assets/readme/screenshots/03-eliminacion.png" width="220" alt="Bracket de eliminación directa">
&nbsp;&nbsp;
<img src="./assets/readme/screenshots/04-campeon.png" width="220" alt="Pantalla de campeón">
</div>

---

## Dos versiones en este repositorio

| | App actual | Versión pública |
|---|---|---|
| Dónde está | Raíz del repositorio | [`publica/`](publica/README.md) |
| Estado | En línea en [GitHub Pages](https://eduaardok.github.io/copa-panas/) | En prueba en [Cloudflare](https://copa-panas.edok.workers.dev) |
| Torneos | Uno a la vez | Varios por dispositivo |
| Formatos | Grupos y eliminación | Grupos y eliminación, liga o solo eliminación |
| Personalización | Mundial o Champions | Plantillas, equipos, colores, logo, puntaje y desempates |
| Servidor | No usa | Solo al compartir: Cloudflare Workers y D1 |
| Compartir | Archivo JSON, sin actualización automática | Enlace para seguir, que se actualiza solo, y enlace secreto para editar |
| Tecnología | HTML, CSS y JavaScript sin compilar | Svelte 5, TypeScript, Vite y Cloudflare Workers |

La app actual solo recibe correcciones y mejoras de aspecto. Lo nuevo va en la versión pública, que puede
importar los torneos exportados desde la actual. Cómo actualizarla:
[`publica/README.md`](publica/README.md#actualizar).

El resto de este documento describe la **app actual**.

## Stack

| Tecnología | Uso |
|---|---|
| HTML5 | Estructura |
| CSS3 + Tailwind CDN | Estilos y layout, mobile-first y adaptado a desktop |
| JavaScript ES6+ | Toda la lógica, sin build ni bundlers |
| Font Awesome CDN | Iconografía — cero emojis en toda la interfaz |
| Google Fonts (Saira) | Tipografía |
| localStorage | Persistencia de datos del torneo |
| Service Worker | Precache de la app y uso offline real tras la primera carga |

Sin Node.js en runtime, sin npm, sin bundlers. Abre `index.html` directo o
sirve el repo como archivos estáticos.

---

## Cómo usar

### Opción A — Abrir directo

```bash
git clone https://github.com/eduaardok/copa-panas.git
cd copa-panas
# Abre index.html en tu navegador
```

### Opción B — GitHub Pages

```
https://eduaardok.github.io/copa-panas/
```

Funciona igual desde el celular — Chrome para Android y Safari para iOS 15+ —
y en navegadores de escritorio modernos. Cárgala una vez con conexión: desde
ahí puedes instalarla como app y seguir usándola sin internet.

---

## Flujo del torneo

<div align="center">
<img src="./assets/readme/flujo-torneo.svg" width="520" alt="Diagrama del flujo de un torneo en Copa Panas">
</div>

---

## Compartir el torneo

La app actual no tiene servidor: para que otra persona vea el torneo se le envía una
copia. Para compartir con un enlace que se actualiza solo está la
[versión pública](https://copa-panas.edok.workers.dev).

1. Ve a **Config → Exportar JSON**
2. Manda el archivo por WhatsApp
3. La otra persona abre la app, toca **Cargar torneo desde JSON** en la
   pantalla de inicio
4. Ve el torneo con los resultados hasta ese momento. Para ver los siguientes hay que
   enviarle otro archivo

---

## Paleta de colores

La app es amarilla y negra en las dos versiones, con tema oscuro y claro:

| Color | Hex | Uso |
|---|---|---|
| Amarillo | `#fac21e` | Cabecera, acción principal, líder y campeón |
| Negro | `#0c0c0c` | Fondo oscuro y texto sobre amarillo |
| Blanco | `#ffffff` | Fondo claro y texto sobre negro |

Los colores de cada competición van en su escudo, en las franjas de la cabecera y en
la pantalla del campeón: azul `#0052c8` y rojo `#e0182d` en Mundial 2026, azul `#2746b8`
y plata `#8a93a3` en Champions League. El sistema completo está en
[`publica/DESIGN.md`](publica/DESIGN.md).

Cada competición aporta su propio pool de equipos, textos y formato sugerido
— el motor de torneo (calendario, posiciones, bracket) no conoce ninguno de
estos valores.

---

## Arquitectura

```
copa-panas/
├── index.html          — estructura HTML, CDN links, registro del service worker
├── styles.css           — estilos custom, animaciones, tema oscuro/claro
├── motor.js              — motor de torneo puro: calendario, posiciones, bracket
├── competiciones.js      — configuración por competición (pools, paletas, textos)
├── validacion.js         — revisión de archivos importados y datos guardados
├── app.js                — orquestación de UI, estado y persistencia
├── sw.js                 — service worker: precache y uso offline
├── manifest.json         — metadata PWA (instalable, íconos, tema)
├── assets/branding/      — favicons, íconos PWA y wordmark
├── tests/                — pruebas del motor, la validación, el service worker y los valores de diseño
├── specs/                — especificaciones de las dos versiones
└── publica/              — versión pública (proyecto aparte)
```

Las pruebas usan Node, pero la app no lo necesita: `node --test tests/*.test.mjs`

`motor.js` no importa ni referencia nada de una competición específica —
ninguna función del motor sabe si está corriendo un Mundial o una Champions.
Todo lo que varía por competición vive en `competiciones.js`, como
configuración pura.

---

## Cómo se construye

Cada funcionalidad nueva nace como una especificación en [`specs/`](./specs)
(objetivo, requisitos, plan técnico y tareas) antes de escribir código. El orden
de trabajo está en la [hoja de ruta](./specs/hoja-de-ruta.md).

Herramientas de apoyo durante el desarrollo:

- **Claude Code** — asistente de programación
- **[GitHub Spec Kit](https://github.com/github/spec-kit)** — flujo de especificaciones
- **[Impeccable](https://github.com/pbakaus/impeccable)** — revisión de diseño de interfaz
- **[Skills de Emil Kowalski](https://github.com/emilkowalski/skills)** — animaciones y detalles de interfaz

La app no depende de ninguna de ellas para funcionar, y su configuración no se
incluye en el repositorio.

---

<div align="center">
Hecho con JavaScript puro para que funcione en cualquier celular, con o sin señal.
</div>
