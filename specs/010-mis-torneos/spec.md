# Feature Specification: Mis torneos

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Aprobada por delegación del responsable

## User Scenarios & Testing

### User Story 1 - Llevar varios torneos (Priority: P1)
1. **Given** dos torneos, **When** se abre uno y se anota un resultado, **Then** el otro no cambia.
2. **Given** un torneo terminado, **When** se archiva, **Then** sale de la lista principal y se puede recuperar.
3. **Given** un torneo, **When** se pide borrarlo, **Then** se confirma antes y se ofrece exportarlo.
4. **Given** un torneo con datos dañados, **When** se abre la lista, **Then** los demás funcionan y ese se puede descargar o borrar.

### User Story 2 - Repetir con el mismo grupo (Priority: P2)
1. **Given** un torneo, **When** se elige "Jugar de nuevo", **Then** se crea otro con los mismos jugadores, reglas y colores, sin resultados.
2. **Given** jugadores de torneos anteriores, **When** se crea uno nuevo, **Then** se pueden agregar tocando su nombre, y borrar del registro.

## Requirements
- **FR-001**: Cada torneo DEBE guardarse por separado, con identidad propia (D1).
- **FR-002**: La lista DEBE mostrar nombre, fase y avance, del más reciente al más antiguo.
- **FR-003**: Con la app abierta en dos pestañas, un cambio en una DEBE verse en la otra y no perderse.
- **FR-004**: El registro de jugadores DEBE ser local y no subirse a la nube (D4).

## Success Criteria
- **SC-001**: Con 50 torneos guardados, la lista abre en menos de 1 segundo.
- **SC-002**: Un torneo dañado nunca impide abrir los demás.
