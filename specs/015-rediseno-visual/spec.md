# Feature Specification: Rediseño visual y de uso

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Aprobada por el responsable a partir de los bocetos
**Alcance**: solo la versión pública (`publica/`). La app actual no cambia.

## User Scenarios & Testing

### Historia 1: Anotar sin buscar (P1)
Quien organiza abre el torneo desde el celular y anota el partido que toca.
1. **Given** un grupo con partidos pendientes, **When** se abre "Partidos", **Then** el siguiente aparece primero, con el botón "Anotar resultado" visible sin desplazarse.
2. **Given** un marcador vacío, **When** se toca "+" una vez, **Then** ese lado queda en 1 y el otro en 0.
3. **Given** un resultado guardado, **When** se borra, **Then** la app ofrece "Deshacer" y al usarlo el torneo vuelve a como estaba.
4. **Given** el aviso de un resultado guardado, **When** se abre otro partido, **Then** el aviso no tapa ningún botón.

### Historia 2: Preparar por pasos (P1)
1. **Given** una pantalla menor de 1024 px, **When** se prepara un torneo, **Then** jugadores, reglas y grupos son pasos entre los que se puede ir y volver sin perder datos.
2. **Given** 8 jugadores con equipo a 390 px, **Then** cada uno ocupa una sola línea.
3. **Given** un escritorio, **Then** todo se ve a la vez y ningún campo se estira.

### Historia 3: Entender quién va ganando (P2)
1. **Given** un partido jugado, **Then** quien gana se distingue por un icono y por el peso del texto, además del color.
2. **Given** la fase de grupos, **Then** la tabla marca a quienes pasarían con los resultados actuales.
3. **Given** un escritorio, **Then** la llave une con líneas cada cruce con el siguiente, hasta el campeón.

### Historia 4: Celebrar (P2)
1. **Given** un torneo terminado, **Then** el campeón se ve en una pantalla propia con su nombre entero y se puede compartir el resultado.

### Casos límite
- Nombres largos: se muestran completos, en varias líneas si hace falta. Nunca se parten a 320 px si caben enteros.
- Con más de 3 partidos pendientes, el resto se despliega con un botón.
- Color principal muy claro, muy oscuro o igual al rojo de borrar: todo sigue legible y borrar se reconoce.
- "Deshacer" no se aplica si el torneo cambió después, por ejemplo desde otro dispositivo.

## Requirements

### Fallos
- **FR-001**: En escritorio, los campos de preparación NO DEBEN estirarse para igualar la altura de la otra columna.
- **FR-002**: Ningún control enfocado con teclado DEBE quedar oculto por las barras fijas (WCAG 2.2, 2.4.11).
- **FR-003**: La opción elegida DEBE distinguirse sin depender del color, también con alto contraste del sistema.
- **FR-004**: Los avisos NO DEBEN tapar los botones de un diálogo.
- **FR-005**: Borrar un resultado DEBE poder deshacerse durante al menos 10 segundos.

### Uso
- **FR-006**: "Partidos" muestra, en orden: el que sigue, los demás pendientes, las posiciones y los jugados.
- **FR-007**: "Armar la llave" pasa a ser la acción principal cuando se jugaron todos los partidos. Antes sigue disponible al final de la pantalla.
- **FR-008**: La tabla marca a los clasificados con la misma regla que usa la llave al armarse.
- **FR-009**: En pantallas táctiles, abrir un partido NO DEBE desplegar el teclado.
- **FR-010**: El título de la pestaña nombra la pantalla y el torneo.
- **FR-011**: Las acciones secundarias DEBEN verse como botones, y cada icono tiene un solo significado.

### Aspecto
- **FR-012**: Los marcadores usan una placa oscura con números claros en los dos temas.
- **FR-013**: El color destacado se reserva para el campeón y la franja. El principal cubre cabecera, acciones y selección.
- **FR-014**: Borrar usa borde rojo e icono, nunca relleno. "Eliminación rápida" deja el rojo como color principal.
- **FR-015**: Texto en 14, 16 y 20 px relativos al tamaño elegido en el navegador. Bebas Neue solo para números, el nombre del torneo, el del campeón y títulos de hasta 3 palabras.
- **FR-016**: Se ofrecen paletas listas además de los colores libres.
- **FR-017**: El campeón ocupa la primera pantalla de la vista principal al terminar el torneo.

## Success Criteria
- **SC-001**: A 390x844 con 32 jugadores, el botón para anotar el siguiente partido queda dentro de la primera pantalla.
- **SC-002**: Anotar un 1-0 toma dos toques desde el diálogo abierto.
- **SC-003**: La preparación con 8 jugadores y equipos no supera 1000 px de alto por paso a 390 px.
- **SC-004**: Todo texto activo cumple 4,5:1 en los dos temas y todo control mide al menos 44 px.
- **SC-005**: Sin desplazamiento lateral de la página a 320, 390, 768 y 1280 px, también con el texto del navegador al 200 %.
- **SC-006**: Los flujos existentes de liga, grupos, eliminación, ida y vuelta, compartir y sin conexión siguen completos.

## Assumptions
- Los torneos y plantillas ya guardados conservan sus colores.
- No cambia el formato de los datos guardados ni el de los enlaces.
