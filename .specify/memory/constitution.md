<!--
Sync Impact Report
- Version change: 1.0.0 → 2.0.0
- Bump rationale: MAJOR. Se redefinen de forma incompatible los Principios I y V y la decisión D1
  (se admite backend mínimo, framework con build y varios torneos).
- Reason for amendment: la app pasa de uso entre amigos a producto público, gratuito y
  personalizable. Los límites originales (sin backend, sin build, un solo torneo) impiden
  compartir torneos, probar el motor automáticamente y servir a organizadores distintos.
- Modified principles:
  - I. Sin backend, sin build tools mientras sea viable → I. Local primero, nube opcional
  - II. Motor de torneo desacoplado de tema y competición → II. Motor de torneo puro y desacoplado
  - IV. Formato de competición como configuración, no como hardcode → IV. Todo lo personalizable
    es configuración
  - V. Un torneo activo, global, sin excepciones → V. Integridad del torneo ante todo
  - III y VI: mismo título; reglas precisadas
- Added sections:
  - Core Principles: VII. Datos externos no confiables y privacidad mínima
  - Restricciones de arquitectura: D5 a D10
  - Transición de v1 a la versión pública
- Modified decisions: D1 (redefinida), D2, D3 y D4 (ampliadas)
- Removed sections: "Mapa de partida — motor vs. tema/competición" (describía un desacople que ya
  se completó en las specs 001 a 007)
- Templates requiring follow-up: none — dependent templates/commands read this file at runtime
  and are not modified by this command.
- Follow-up TODOs: none (CLAUDE.md alineado con esta versión el 2026-12-29)
-->

# Copa Panas Constitution

Copa Panas es una app web pública y gratuita para organizar torneos entre amigos, de principio a
fin. Cualquier persona puede crear un torneo sin registrarse, personalizarlo, jugarlo sin conexión
y compartirlo mediante un enlace. Nació como "Torneo Amigos FC 26" y evolucionó a una app
multi-competición de archivos estáticos. Esta versión de la constitución gobierna su paso a
producto público. No hay presión de fecha: se prioriza la corrección sobre la velocidad.

## Core Principles

### I. Local primero, nube opcional
Crear, jugar y terminar un torneo DEBE funcionar por completo en el dispositivo, sin conexión
después de la primera carga y sin cuenta. La nube es una capa opcional que solo interviene cuando
el organizador decide compartir.
- Una caída del servicio en la nube NO DEBE impedir registrar resultados.
- Los cambios hechos sin conexión en un torneo compartido DEBEN sincronizarse al recuperarla.
- Un conflicto entre versiones NO DEBE resolverse descartando datos en silencio.
- El backend DEBE limitarse a guardar, leer y compartir torneos. No duplica reglas del motor.

*Razón: los resultados se registran en vivo desde el celular, a menudo con mala conexión.*

### II. Motor de torneo puro y desacoplado
El motor (calendario, posiciones, desempates, generación y avance de la eliminación) DEBE ser
código sin dependencias de interfaz, framework, almacenamiento, red ni competición.
- Opera solo sobre los datos y la configuración que recibe como parámetros.
- NO DEBE contener nombres de competición, colores, textos de marca ni listas de equipos.
- Toda regla del motor DEBE tener pruebas automáticas. Un fallo corregido DEBE sumar la prueba que
  lo reproduce.

*Razón: el motor sobrevive a cualquier cambio de interfaz y es donde un error arruina un torneo.*

### III. Spec-driven, no vibe coding
Ninguna funcionalidad se implementa sin spec previa (objetivo, restricciones y criterios de
aceptación). Los artefactos `spec.md`, `plan.md` y `tasks.md` son la fuente de verdad. Si el código
necesita divergir, primero se actualiza la spec con su razón.

*Razón: es el método de trabajo elegido explícitamente para este proyecto.*

### IV. Todo lo personalizable es configuración
Formato, reglas de puntaje, desempates, equipos, colores y textos de un torneo son datos, nunca
ramas de código por nombre de competición.
- Las competiciones incluidas DEBEN ser plantillas que usan el mismo esquema que las creadas por
  el usuario, sin privilegios especiales.
- Toda plantilla sugiere valores que el usuario puede editar antes de iniciar el torneo.
- Agregar una plantilla NO DEBE exigir cambios en el motor.

*Razón: una app para cualquiera no puede depender de que alguien programe cada competición.*

### V. Integridad del torneo ante todo
Ninguna acción puede dejar un torneo en un estado incoherente ni destruir datos sin aviso.
- Cada clasificado DEBE terminar como campeón o eliminado por una derrota registrada. Nadie
  desaparece del cuadro.
- El sistema DEBE admitir cualquier número de participantes dentro de los límites publicados,
  par o impar.
- Toda corrección DEBE dejar coherentes las rondas posteriores y el campeón (ver D8).
- Reemplazar, borrar o reiniciar un torneo DEBE pedir confirmación explícita.
- Si no se puede guardar, la app DEBE avisar que el cambio no quedó guardado.

*Razón: la auditoría de diciembre de 2026 encontró fallos que eliminaban jugadores, conservaban
campeones incorrectos y reemplazaban torneos sin preguntar.*

### VI. Compatibilidad con Impeccable y las skills de Emil Kowalski
Toda decisión de UI y animación DEBE poder ejecutarse con esas skills: propósito claro en cada
animación, `transform`/`opacity` antes que cambios de layout, respeto a `prefers-reduced-motion` y
coherencia entre pantallas y competiciones.
- La interfaz es mobile-first y DEBE definir su comportamiento en móvil, tablet y escritorio.
- Toda acción DEBE poder completarse con teclado, y el zoom del navegador NO DEBE bloquearse.
- Los colores elegidos por el usuario NO DEBEN volver ilegible el texto.
- La interfaz NO DEBE usar emojis. Los iconos e ilustraciones son SVG; v1 conserva además los
  iconos de Font Awesome que ya usa.

*Razón: la personalización y el uso público amplían quién usa la app y cómo puede verse.*

### VII. Datos externos no confiables y privacidad mínima
Todo dato que no nace en la sesión actual (archivo importado, enlace, respuesta de la nube o
almacenamiento local) DEBE validarse contra el esquema versionado antes de reemplazar el estado.
- Un dato inválido se rechaza sin alterar los torneos existentes ni impedir que la app abra.
- Ningún texto o identificador externo DEBE insertarse como HTML sin escapar.
- El servidor DEBE validar permisos, forma y tamaño de cada escritura.
- Solo se guardan los datos que el torneo necesita. No se piden correos, teléfonos ni cuentas.
- Antes de compartir, la app DEBE informar que quien tenga el enlace verá los nombres.

*Razón: al compartir torneos, un archivo o enlace puede venir de cualquiera.*

## Restricciones de arquitectura (decisiones cerradas)

Estas decisiones son vinculantes para cualquier spec o plan posterior. No se reabren sin una razón
nueva documentada.

### D1 — Varios torneos por dispositivo
- El organizador puede tener varios torneos y gestionarlos en una lista: crear, abrir, archivar
  y borrar.
- Cada torneo tiene identidad propia y se guarda de forma independiente: un fallo en uno no
  afecta a los demás.
- Reemplaza la regla de un único torneo activo de la versión 1.0.0.

### D2 — Asignación de equipos: mismo mecanismo en todas las competiciones
- Todas las competiciones ofrecen sorteo y asignación manual.
- La lista de equipos y los textos del flujo son configuración. El usuario puede editar la lista
  o crear la suya.

### D3 — Formato personalizable, con valores sugeridos por plantilla
- Grupos, eliminación y final se configuran por separado, a partido único o ida y vuelta.
- Los formatos objetivo son liga, solo eliminación y grupos más eliminación.
- Los puntos por resultado y el orden de los desempates son configurables.
- La configuración queda fija al iniciar el torneo. Cambiarla después requiere una spec propia.

### D4 — Registro de jugadores reutilizable
- Cada torneo arranca sin jugadores y permite importarlos de un registro local acumulado.
- El registro es independiente de los torneos y NO se sube a la nube.

### D5 — Compartir por enlaces, sin cuentas
- Un torneo compartido tiene dos enlaces: uno público de solo lectura y uno secreto de edición.
- Quien tenga el enlace de edición puede editar. Perderlo implica no poder recuperarlo, y la app
  DEBE advertirlo al crearlo.
- Los enlaces no pueden ser adivinables. El servidor no guarda el secreto en texto plano y el
  enlace público no permite deducirlo.
- El organizador DEBE poder dejar de compartir y borrar la copia en la nube.
- Agregar cuentas requiere enmendar esta decisión.

### D6 — Stack de la versión pública
- Interfaz en Svelte 5 con TypeScript y Vite. El resultado de la compilación son archivos
  estáticos.
- Node se usa solo para desarrollo, pruebas, compilación y despliegue.
- Los estilos, fuentes e iconos se sirven desde la propia app, sin CDN en tiempo de ejecución.
- La versión pública requiere HTTP(S). Deja de garantizarse la apertura directa con `file://`.
- Toda dependencia nueva se justifica en el plan correspondiente.

### D7 — Alojamiento gratuito y reemplazable
- El alojamiento DEBE poder operar en un plan gratuito y no pausarse por inactividad.
- El punto de partida es Cloudflare Workers con D1. Se confirma en el plan de la spec de torneos
  compartidos.
- El acceso a la nube queda detrás de una interfaz propia, para poder cambiar de proveedor.

### D8 — Correcciones que alteran rondas posteriores
- Si una corrección cambia quién avanza, la app muestra los partidos posteriores afectados y pide
  confirmación.
- Al confirmar, se borran solo los resultados que dependían del cruce corregido y se recalculan
  los cruces y el campeón. Al cancelar, nada cambia.
- Si la corrección deja un cruce empatado, DEBE volver a pedir el desempate.

### D9 — Pases directos (byes)
- Si los clasificados no son potencia de dos, el cuadro se completa con pases directos en la
  primera ronda, asignados a los mejor clasificados.
- El cuadro sugerido separa a los mejores para que no se crucen al inicio. El organizador puede
  modificarlo antes de confirmar.

### D10 — Uso gratuito y nombres genéricos
- La versión pública es gratuita.
- Las plantillas incluidas usan nombres genéricos, como "Copa de selecciones" o "Copa de clubes".
  No se usan nombres, logotipos ni escudos de competiciones de terceros.
- El usuario DEBE poder cambiar el nombre de cualquier plantilla para su propio uso. Renombrarla
  conserva su formato, reglas, equipos y colores, salvo que también decida editarlos.
- El nombre personalizado se muestra en toda la app y en el torneo compartido, y no modifica la
  plantilla original ni la de otros usuarios.
- Los nombres que escriba un usuario son contenido suyo, no parte del producto.
- Monetizar requiere enmendar esta decisión.

## Transición de v1 a la versión pública

La app actual (v1: HTML, CSS y JavaScript sin compilación, en GitHub Pages) sigue disponible hasta
que la versión pública la reemplace.

- **En v1 solo se corrigen fallos que dañan torneos o pierden datos:** pases directos, correcciones
  de resultados, desempates, grupos inválidos, pérdida de datos durante la preparación, validación de
  importaciones y la entrega de actualizaciones a quienes ya tienen la app guardada. Los demás
  fallos se resuelven en la versión pública. v1 no recibe funciones nuevas.
- **Las correcciones del motor DEBEN incluir pruebas reutilizables** en la versión pública.
- **v1 conserva sus restricciones técnicas:** la app servida no requiere compilación y sigue
  abriendo con `file://`. Las pruebas pueden usar Node sin formar parte de ella.
- **v1 queda exenta de D1, D5, D6, D7 y D10** hasta su reemplazo. Los Principios V y VII le aplican
  en el alcance del primer punto.
- **Los torneos exportados desde v1 DEBEN poder importarse** en la versión pública. El navegador no
  traslada los datos entre dominios, así que v1 DEBE avisar cómo exportarlos antes del cambio.
- **v1 no se retira** hasta que la versión pública cubra todo su flujo actual, incluido el uso sin
  conexión.

## Fuera de alcance de esta constitución

Se resuelve en las specs correspondientes:
- Límites de participantes, tamaño de logo y cantidad de torneos.
- Tiempo de conservación de torneos compartidos y protección contra abuso.
- Mecanismo concreto de sincronización y de resolución de conflictos.
- Frecuencia de actualización para espectadores.
- Dominio propio, paletas y nombres definitivos de las plantillas.

## Governance

Esta constitución tiene precedencia sobre cualquier spec, plan, tarea o guía del proyecto,
incluido `CLAUDE.md`. Si un artefacto entra en conflicto con un principio o decisión, se ajusta el
artefacto o se enmienda la constitución. El conflicto nunca se ignora en silencio.

**Procedimiento de enmienda**: todo cambio requiere la aprobación del responsable del proyecto,
una justificación en el Sync Impact Report y un incremento de versión semántica: MAJOR para
remociones o redefiniciones incompatibles; MINOR para principios, decisiones o secciones nuevas, o
ampliaciones sustanciales; PATCH para aclaraciones y correcciones no semánticas.

**Revisión de cumplimiento**: toda spec, plan y lista de tareas DEBE verificarse contra los
Principios I a VII y las decisiones D1 a D10 antes de implementarse. Un conflicto sin resolver
bloquea el avance. Las specs 001 a 007 se conservan como registro histórico de v1 y no se
reescriben.

**Version**: 2.0.0 | **Ratified**: 2026-08-23 | **Last Amended**: 2026-12-29
