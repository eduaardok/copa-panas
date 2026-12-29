# Feature Specification: Integridad de torneos en la app actual

**Feature Branch**: `008-integridad-torneos-v1`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "Correcciones de la app actual (v1) que dañan torneos, según la constitución 2.0.0: pases directos para cualquier número de clasificados, correcciones de resultados que recalculan rondas posteriores y campeón con aviso y confirmación, desempate al corregir la ida, validación y confirmación al importar, y entrega de actualizaciones a quienes ya tienen la app guardada. Incluye pruebas reutilizables del motor. Se suman el desempate directo en ida y vuelta, los grupos inválidos y la pérdida de datos durante la preparación."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Eliminación con cualquier número de clasificados (Priority: P1)

Un organizador termina la fase de grupos y clasifica a 5, 6, 7 u otra cantidad de jugadores. La app
arma un cuadro completo: si faltan rivales, los mejor clasificados reciben un pase directo a la
segunda ronda. Nadie desaparece del torneo sin haber perdido.

**Why this priority**: Hoy los clasificados impares no pueden jugar la eliminación. Con 6 o 10, un
ganador desaparece del cuadro. El torneo termina con un resultado injusto.

**Independent Test**: Completar eliminaciones con cada cantidad de clasificados entre 2 y 32 y
comprobar que todos, salvo el campeón, tienen una derrota registrada.

**Acceptance Scenarios**:

1. **Given** 5 clasificados, **When** el organizador arma los cruces, **Then** la app propone un
   cruce y tres pases directos para los tres mejores.
2. **Given** 6 clasificados, **When** se juega la primera ronda, **Then** las semifinales tienen
   cuatro jugadores: los dos ganadores y los dos con pase directo.
3. **Given** 8 clasificados, **When** se proponen los cruces, **Then** no hay pases directos y los
   dos mejores solo pueden enfrentarse en la final.
4. **Given** una propuesta de cruces, **When** el organizador cambia rivales o pases directos,
   **Then** la app solo permite confirmar si cada clasificado aparece exactamente una vez.
5. **Given** un cuadro con pases directos, **When** se consulta la llave o el inicio, **Then** cada
   pase se identifica como "Pase directo" y no como un partido pendiente.

---

### User Story 2 - Corregir un resultado sin dejar un campeón equivocado (Priority: P1)

Un organizador descubre que anotó mal un partido de eliminación. Al corregirlo, la app le muestra
qué partidos posteriores dejan de ser válidos y le pide confirmar antes de tocar nada.

**Why this priority**: Hoy la corrección se guarda, pero la final y el campeón no cambian.

**Independent Test**: Terminar un torneo de 8 clasificados, invertir un resultado de cuartos y
comprobar que solo se borran la semifinal y la final que dependían de él.

**Acceptance Scenarios**:

1. **Given** una final ya jugada, **When** se corrige una semifinal y cambia quién avanza, **Then**
   la app lista los partidos afectados y pide confirmación.
2. **Given** ese aviso, **When** el organizador confirma, **Then** el nuevo ganador ocupa su lugar en
   la final, el resultado de esa final se borra y el torneo deja de tener campeón.
3. **Given** ese aviso, **When** el organizador cancela, **Then** el torneo queda exactamente como
   estaba.
4. **Given** un partido ya jugado, **When** se corrige el marcador sin cambiar quién avanza,
   **Then** se guarda sin aviso y las rondas posteriores se conservan.
5. **Given** un cruce de ida y vuelta terminado, **When** se corrige la ida y el global queda
   empatado, **Then** la app pide el desempate antes de guardar.
6. **Given** dos semifinales jugadas, **When** se corrige una, **Then** el resultado de la otra se
   conserva.

---

### User Story 3 - Importar sin perder ni romper nada (Priority: P1)

Un organizador importa un archivo de torneo. La app lo revisa primero. Si no sirve, explica que no
pudo usarlo y conserva el torneo activo. Si sirve, pide permiso antes de reemplazarlo.

**Why this priority**: Hoy un archivo vacío reemplaza el torneo, uno con una competición
desconocida impide abrir la app y uno manipulado puede ejecutar código.

**Independent Test**: Importar un conjunto de archivos válidos, vacíos, incompletos y manipulados
con un torneo activo, y comprobar el estado del torneo tras cada intento y tras recargar.

**Acceptance Scenarios**:

1. **Given** un torneo activo, **When** se importa un archivo inválido, **Then** aparece un mensaje
   de rechazo y el torneo activo no cambia, tampoco después de recargar.
2. **Given** un torneo activo, **When** se importa un archivo válido, **Then** la app muestra el
   nombre del torneo entrante y pide confirmar el reemplazo.
3. **Given** ningún torneo activo, **When** se importa un archivo válido, **Then** se abre
   directamente en la fase que corresponde.
4. **Given** un archivo con código en un nombre o identificador, **When** se importa, **Then** se
   rechaza o se muestra como texto, pero nunca se ejecuta.
5. **Given** un archivo exportado por una versión anterior de la app, **When** se importa, **Then**
   sigue funcionando.
6. **Given** datos guardados en el dispositivo que no se pueden leer, **When** se abre la app,
   **Then** la app abre, avisa y permite descargar esos datos antes de empezar de nuevo.

---

### User Story 4 - Corregir un resultado de grupos con la eliminación iniciada (Priority: P2)

Un organizador corrige un partido de grupos cuando la eliminación ya empezó. Si la corrección
cambia el orden de la tabla, la app se lo advierte y le deja decidir.

**Why this priority**: Hoy la tabla cambia sin aviso y puede contradecir a los clasificados. Es
menos frecuente que corregir la eliminación.

**Independent Test**: Iniciar una eliminación, corregir un partido de grupos que cambie el orden y
probar por separado las tres respuestas posibles.

**Acceptance Scenarios**:

1. **Given** la eliminación iniciada, **When** una corrección de grupos cambia el orden de la
   clasificación, **Then** la app ofrece mantener la eliminación, volver a definir clasificados o
   cancelar.
2. **Given** ese aviso, **When** elige mantener, **Then** se guarda el resultado de grupos y la
   eliminación queda intacta.
3. **Given** ese aviso, **When** elige volver a definir clasificados, **Then** se guarda el resultado,
   se borra toda la eliminación y se abre la pantalla de clasificados con la tabla actualizada.
4. **Given** la eliminación iniciada, **When** la corrección no cambia el orden, **Then** se guarda
   sin aviso.

---

### User Story 5 - Preparar el torneo sin perder datos ni crear grupos inválidos (Priority: P2)

Un organizador escribe los nombres, ajusta la cantidad de jugadores, reparte los grupos y quizá
recarga la página a mitad del proceso. Lo que ya escribió o decidió sigue ahí, y la app no le deja
iniciar un torneo que no se puede terminar.

**Why this priority**: Son fallos frecuentes al empezar. Los grupos inválidos dañan el torneo; los
otros obligan a repetir trabajo.

**Independent Test**: Recorrer la preparación con 5 jugadores, cambiando la cantidad, recargando en
cada pantalla y dejando jugadores sin asignar.

**Acceptance Scenarios**:

1. **Given** cuatro nombres escritos, **When** se aumenta la cantidad a cinco, **Then** los cuatro
   nombres se conservan y aparece un campo vacío.
2. **Given** cinco nombres escritos, **When** se reduce la cantidad a cuatro y luego se vuelve a
   cinco, **Then** se recuperan los cinco nombres.
3. **Given** la asignación de equipos o la configuración de grupos abierta, **When** se recarga,
   **Then** la pantalla muestra a todos los jugadores y sus equipos ya confirmados.
4. **Given** grupos manuales con un jugador sin asignar, **When** se confirma, **Then** la app lo
   impide e indica quién falta.
5. **Given** todos los jugadores repartidos en dos grupos, **When** se confirma, **Then** se crean
   exactamente dos grupos.
6. **Given** cualquier reparto, por sorteo o manual, **When** un grupo queda con menos de dos
   jugadores, **Then** la app no permite iniciar el torneo y explica el motivo.

---

### User Story 6 - Recibir las correcciones en una app ya guardada (Priority: P2)

Una persona que ya tiene la app instalada o guardada recibe un aviso cuando hay una versión nueva y
decide cuándo actualizar, sin perder su torneo.

**Why this priority**: Sin esto, las demás correcciones pueden no llegar a quienes ya usan la app.

**Independent Test**: Abrir la versión anterior, publicar la nueva, comprobar la llegada del cambio y
repetir con una publicación posterior para verificar el aviso.

**Acceptance Scenarios**:

1. **Given** la app abierta con esta versión, **When** se publica una posterior y la app la detecta,
   **Then** aparece un aviso con la opción de actualizar.
2. **Given** ese aviso, **When** la persona lo ignora, **Then** puede seguir usando la app sin
   recargas ni interrupciones.
3. **Given** un torneo en curso, **When** la persona acepta actualizar, **Then** la app se recarga con
   la versión nueva y el torneo completo.
4. **Given** la app ya actualizada, **When** se abre sin conexión, **Then** funciona por completo.

---

### User Story 7 - Tabla justa en grupos de ida y vuelta (Priority: P3)

Cuando varios jugadores empatan en puntos, diferencia y goles, la app decide con todos los partidos
que jugaron entre ellos, no solo con el primero.

**Why this priority**: Puede cambiar quién clasifica, pero exige un empate en tres criterios.

**Independent Test**: Cargar un grupo de ida y vuelta con dos jugadores empatados y comprobar que
queda arriba quien ganó el enfrentamiento global.

**Acceptance Scenarios**:

1. **Given** dos empatados que se ganaron un partido cada uno, 1-0 y 0-3, **When** se ordena la
   tabla, **Then** queda arriba quien ganó 3-1 en el global.
2. **Given** tres jugadores empatados, **When** se ordena la tabla, **Then** se comparan los partidos
   jugados entre los tres.
3. **Given** los mismos resultados, **When** cambia el orden en que se registraron los jugadores,
   **Then** la clasificación no cambia si los criterios deportivos deciden.

### Edge Cases

- **Torneo guardado con una ronda en curso de cantidad impar** (creado antes de esta corrección): al
  completarla, quien no tenga rival avanza con pase directo en lugar de desaparecer.
- **Torneo guardado que ya perdió a un jugador o tiene un campeón incoherente**: la app no lo modifica
  sola. Avisa y permite volver a definir los clasificados.
- **Corrección en una ronda lejana**: se borran en cadena todos los resultados que dependían del
  cruce, hasta la final si hace falta.
- **Corrección que no altera a los participantes siguientes, solo el tipo de desempate**: se guarda
  sin aviso.
- **Dos clasificados**: se juega directamente la final, con el formato elegido para ella.
- **Empate total tras todos los criterios**: se conserva un orden estable y el organizador decide a
  quién clasificar.
- **Archivo con referencias rotas**, como un partido con un jugador inexistente: se rechaza.
- **Sin espacio para guardar**: la app avisa que el cambio no quedó guardado y permite exportar.
- **Cerrar el sorteo a mitad de la animación y volver a abrirlo**: solo se muestra el sorteo nuevo.

## Requirements *(mandatory)*

### Functional Requirements

**Eliminación**

- **FR-001**: El sistema DEBE permitir una eliminación con cualquier cantidad de clasificados entre 2
  y el total de participantes, par o impar.
- **FR-002**: Si la cantidad no es potencia de dos, el sistema DEBE completar la primera ronda con los
  pases directos necesarios y proponerlos para los mejor clasificados.
- **FR-003**: La propuesta DEBE ubicar a los mejores en lados separados del cuadro, de modo que los dos
  primeros solo puedan cruzarse en la final.
- **FR-004**: El organizador DEBE poder modificar cruces y pases directos antes de confirmar. El
  sistema DEBE rechazar clasificados repetidos, ausentes o una cantidad de pases incorrecta.
- **FR-005**: Al terminar, todo clasificado que no sea campeón DEBE tener una derrota registrada en un
  cruce.
- **FR-006**: Los pases directos DEBEN verse identificados en la llave, el inicio y el resumen, y no
  contar como partidos.

**Correcciones**

- **FR-007**: Al corregir un partido de eliminación, el sistema DEBE determinar si cambia quién avanza
  antes de guardar.
- **FR-008**: Si cambia y hay cruces posteriores, el sistema DEBE listar los partidos con resultado
  que se borrarán y pedir confirmación. Si ninguno tiene resultado, los recalcula sin aviso.
- **FR-009**: Al confirmar, DEBEN borrarse solo los resultados dependientes, actualizarse los
  participantes y retirarse el campeón si corresponde. Al cancelar, nada DEBE cambiar.
- **FR-010**: Si una corrección de cualquier partido de un cruce deja el global empatado, el sistema
  DEBE exigir el desempate antes de guardar.
- **FR-011**: Si una corrección de grupos cambia el orden de la clasificación con la eliminación
  iniciada, el sistema DEBE ofrecer mantenerla, volver a definir clasificados o cancelar.

**Importación y datos guardados**

- **FR-012**: El sistema DEBE comprobar estructura, competición, fase, referencias y valores de un
  archivo antes de modificar cualquier dato.
- **FR-013**: Un archivo inválido DEBE rechazarse con un mensaje comprensible, sin cambiar el torneo
  activo.
- **FR-014**: Un archivo válido DEBE requerir confirmación si reemplaza un torneo activo.
- **FR-015**: Ningún contenido importado o guardado DEBE poder ejecutarse.
- **FR-016**: El sistema DEBE aceptar los archivos y torneos guardados por versiones anteriores.
- **FR-017**: Si los datos guardados no se pueden usar, la app DEBE abrir igualmente, avisar y permitir
  descargarlos. NO DEBE borrarlos sin confirmación.
- **FR-018**: Si un cambio no se puede guardar, el sistema DEBE avisarlo de forma explícita y no
  mostrar un mensaje de éxito.

**Preparación**

- **FR-019**: Cambiar la cantidad de jugadores NO DEBE borrar los nombres escritos en esa sesión.
- **FR-020**: Recargar durante la asignación de equipos o la configuración de grupos DEBE volver a
  mostrar los datos ya confirmados.
- **FR-021**: El sistema DEBE impedir el inicio con jugadores sin asignar o grupos de menos de dos
  jugadores, y NO DEBE crear grupos adicionales a los elegidos.
- **FR-022**: Un sorteo cancelado NO DEBE seguir modificando la pantalla ni mezclarse con el siguiente.

**Clasificación**

- **FR-023**: Entre empatados en puntos, diferencia de gol y goles a favor, el sistema DEBE comparar,
  en este orden, puntos, diferencia de gol y goles en todos los partidos jugados entre ellos.
- **FR-024**: Las reglas de FR-001 a FR-011 y FR-023 DEBEN quedar cubiertas por pruebas automáticas
  independientes de la interfaz y reutilizables en la versión pública.

**Actualizaciones**

- **FR-025**: Esta versión DEBE llegar a quienes ya tienen guardada la anterior, sin que borren datos
  manualmente.
- **FR-026**: Al detectar una versión posterior, la app DEBE ofrecer actualizar. NO DEBE recargarse sin
  que la persona lo acepte.
- **FR-027**: Actualizar DEBE conservar el torneo activo y el registro de jugadores.

**Restricciones generales**

- **FR-028**: Los avisos nuevos DEBEN poder usarse en móvil y escritorio, con teclado, y no contener
  emojis.
- **FR-029**: La app DEBE seguir funcionando sin conexión y al abrirse directamente desde un archivo.

### Key Entities

- **Cruce**: enfrentamiento de una ronda. Tiene uno o dos partidos, o un pase directo, y un ganador.
  Sabe a qué cruce de la ronda siguiente alimenta.
- **Pase directo**: avance de un clasificado sin jugar la primera ronda. No tiene marcador.
- **Corrección**: cambio sobre un partido ya jugado, con la lista de resultados que invalida.
- **Archivo de torneo**: copia exportada de un torneo, con su versión. No es confiable hasta validarse.
- **Clasificación**: orden de los jugadores según los criterios deportivos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100 % de las cantidades de clasificados entre 2 y 32 termina con un campeón y sin
  jugadores desaparecidos, en partido único y en ida y vuelta.
- **SC-002**: Tras cualquier corrección confirmada, el 100 % de los cruces posteriores coincide con los
  ganadores registrados.
- **SC-003**: Tras cancelar una corrección o una importación, el torneo es idéntico al anterior en el
  100 % de los casos probados.
- **SC-004**: Ningún archivo del conjunto de pruebas inválido o manipulado altera el torneo activo,
  ejecuta código ni impide abrir la app.
- **SC-005**: En una simulación de al menos 100.000 grupos de ida y vuelta, ningún jugador queda por
  debajo de otro al que superó en el desempate directo.
- **SC-006**: Un organizador completa la preparación con 5 jugadores, incluidas una recarga y un cambio
  de cantidad, sin volver a escribir ningún nombre confirmado ni visible antes del cambio.
- **SC-007**: Quien tenga guardada la versión anterior recibe esta como máximo en la segunda apertura
  completa con conexión.
- **SC-008**: Todos los torneos de ejemplo exportados antes de este cambio se importan correctamente.

## Assumptions

- Aplica solo a la app actual (v1). No agrega varios torneos, nube, cuentas ni personalización.
- Se mantienen el límite de 4 a 32 participantes y un único torneo activo.
- El orden para repartir pases directos es la clasificación general que la app ya calcula.
- Evitar que rivales del mismo grupo se crucen en la primera ronda queda fuera; el organizador puede
  ajustar los cruces.
- La versión anterior no sabe mostrar avisos de actualización. Por eso, la primera entrega ocurre
  cuando la persona cierra por completo la app y la vuelve a abrir; el aviso rige desde entonces.
- Los nombres escritos y aún no confirmados pueden perderse al recargar.

## Out of Scope

- Equipos repetidos en la asignación manual.
- Rendimiento de estilos, bloqueo de zoom y accesibilidad de las pantallas existentes.
- Cambio de nombres de competiciones, que corresponde a la versión pública.
- Cualquier función incluida en la hoja de ruta de la versión pública (`specs/hoja-de-ruta.md`).
