# Feature Specification: Plantillas y personalización

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Aprobada por delegación del responsable

## User Scenarios & Testing

### User Story 1 - Renombrar conservando el formato (Priority: P1)
1. **Given** "Copa de clubes", **When** la persona la renombra, **Then** el nombre nuevo se ve en toda la app y conserva formato, reglas, equipos y colores (D10).
2. **Given** una plantilla incluida y renombrada, **When** se elige restaurar, **Then** vuelve a su versión original.
3. **Given** un torneo ya creado, **When** se cambia la plantilla, **Then** ese torneo no cambia.

### User Story 2 - Crear una plantilla propia (Priority: P2)
1. **Given** cualquier plantilla o torneo, **When** se guarda como plantilla, **Then** aparece junto a las incluidas.
2. **Given** una plantilla, **When** se editan equipos, colores y reglas, **Then** los torneos nuevos los usan.

### User Story 3 - Que se siga leyendo (Priority: P2)
1. **Given** cualquier color elegido, **When** se aplica, **Then** el texto cumple contraste 4,5:1 en ambos temas.
2. **Given** una foto grande como logo, **When** se agrega, **Then** se reduce automáticamente.

## Requirements
- **FR-001**: Las plantillas incluidas y las propias DEBEN usar el mismo esquema (Principio IV).
- **FR-002**: Las incluidas DEBEN tener nombres genéricos: "Copa de selecciones", "Copa de clubes", "Liga de amigos" y "Eliminación rápida".
- **FR-003**: DEBE poder jugarse sin equipos, solo con nombres de jugadores.
- **FR-004**: Los colores de éxito, error y eliminación NO DEBEN cambiar con la personalización.

## Success Criteria
- **SC-001**: Renombrar una plantilla toma menos de 15 segundos.
- **SC-002**: 100 % de una muestra de 5.000 colores aleatorios cumple el contraste.
