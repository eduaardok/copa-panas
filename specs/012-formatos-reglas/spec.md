# Feature Specification: Formatos y reglas

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Aprobada por delegación del responsable

## User Scenarios & Testing

### User Story 1 - Elegir cómo se juega (Priority: P1)
1. **Given** formato liga, **When** se juegan todos los partidos, **Then** el primero de la tabla es campeón; si hay empate total en el primer lugar, el organizador elige.
2. **Given** solo eliminación, **When** se confirma la lista, **Then** se arma la llave por sorteo, editable, con pases directos.
3. **Given** grupos y eliminación, **When** terminan los grupos, **Then** se eligen los clasificados.

### User Story 2 - Ajustar las reglas (Priority: P2)
1. **Given** puntos 2-1-0, **When** se ganan dos partidos, **Then** la tabla suma 4.
2. **Given** el orden de desempates cambiado, **When** hay empate en puntos, **Then** la tabla aplica ese orden.

## Requirements
- **FR-001**: Criterios disponibles: resultado entre empatados, diferencia de gol, goles a favor y victorias, en el orden elegido.
- **FR-002**: Las reglas DEBEN quedar fijas al iniciar el torneo (D3).
- **FR-003**: Corregir un resultado de una liga terminada DEBE recalcular al campeón.
- **FR-004**: Los partidos de liga y grupos DEBEN mostrarse por jornadas, sin que nadie juegue dos veces en una.

## Success Criteria
- **SC-001**: Todas las combinaciones de formato, ida y vuelta y cantidad de jugadores entre 2 y 32 terminan con campeón.
