# Feature Specification: Base de la versión pública

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Aprobada por delegación del responsable

## User Scenarios & Testing

### User Story 1 - Completar un torneo sin conexión (Priority: P1)
Una persona crea un torneo, reparte grupos, anota resultados, arma la llave y ve al campeón, sin cuenta y sin conexión después de la primera carga.

**Independent Test**: recorrer un torneo de 5 y otro de 8 jugadores con la red desconectada.
1. **Given** la app ya abierta una vez, **When** se abre sin conexión, **Then** permite completar un torneo.
2. **Given** cualquier paso, **When** se recarga, **Then** se conserva todo lo escrito, incluidos los borradores.
3. **Given** cualquier número de participantes entre 2 y 32, **When** se completa, **Then** hay un campeón y nadie desaparece.

### User Story 2 - Traer torneos de la app anterior (Priority: P2)
1. **Given** un archivo exportado de v1, **When** se importa, **Then** se agrega como torneo nuevo con sus resultados, sin reemplazar otros.
2. **Given** un archivo inválido, **When** se importa, **Then** se explica el motivo y nada cambia.

### User Story 3 - Usarla en cualquier pantalla y con teclado (Priority: P2)
1. **Given** 375, 768 y 1280 px de ancho, **When** se recorre la app, **Then** no hay desborde horizontal de la página y cada ancho aprovecha el espacio.
2. **Given** solo teclado, **When** se crea y juega un torneo, **Then** todas las acciones son alcanzables con foco visible.

## Requirements
- **FR-001**: El motor DEBE pasar los mismos casos de prueba que v1, además de los propios.
- **FR-002**: La app DEBE funcionar sin conexión después de la primera carga y no pedir recursos a terceros.
- **FR-003**: Todo cambio DEBE guardarse al instante; un fallo al guardar DEBE avisarse.
- **FR-004**: Las correcciones DEBEN seguir D8; los pases directos, D9.
- **FR-005**: Toda importación DEBE validarse (Principio VII).
- **FR-006**: La interfaz DEBE usar iconos SVG propios, sin emojis, con temas claro y oscuro.
- **FR-007**: Una versión nueva DEBE avisarse y aplicarse solo con aceptación.

## Success Criteria
- **SC-001**: Descarga inicial menor a 200 KB comprimidos, sin contar imágenes de marca.
- **SC-002**: Un torneo de 5 jugadores se crea y se empieza en menos de 2 minutos.
- **SC-003**: 100 % de las acciones principales operables con teclado.

## Assumptions
- Convive con v1 en la carpeta `publica/` hasta su lanzamiento.
- El mínimo baja de 4 a 2 participantes: los formatos nuevos lo permiten sin casos especiales.
