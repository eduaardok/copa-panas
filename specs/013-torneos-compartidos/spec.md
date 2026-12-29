# Feature Specification: Torneos compartidos

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Aprobada por delegación del responsable

## User Scenarios & Testing

### User Story 1 - Seguir un torneo desde un enlace (Priority: P1)
1. **Given** un torneo, **When** se comparte, **Then** la app avisa que los nombres serán visibles y entrega un enlace para ver y otro para editar.
2. **Given** el enlace para ver, **When** alguien lo abre, **Then** ve tabla, partidos y llave, sin poder editar, y se actualiza sola.

### User Story 2 - Editar desde otro dispositivo (Priority: P1)
1. **Given** el enlace de edición, **When** se abre en otro teléfono, **Then** el torneo se agrega a "Mis torneos" y se puede editar.
2. **Given** cambios sin conexión, **When** vuelve la conexión, **Then** se suben solos.
3. **Given** cambios en dos dispositivos a la vez, **When** chocan, **Then** la persona elige cuál conservar y el otro queda como copia local.

### User Story 3 - Dejar de compartir (Priority: P2)
1. **Given** un torneo compartido, **When** se deja de compartir, **Then** se borra de la nube, los enlaces dejan de funcionar y la copia local sigue.

## Requirements
- **FR-001**: Los enlaces DEBEN cumplir D5: no adivinables, secreto guardado solo como huella, y el público no revela el de edición.
- **FR-002**: El secreto NO DEBE viajar en la dirección de ninguna petición ni quedar en registros.
- **FR-003**: El servidor DEBE validar cada torneo con las mismas reglas que la app, limitar tamaño (256 KB) y frecuencia.
- **FR-004**: Los torneos compartidos sin cambios ni visitas durante 180 días DEBEN borrarse de la nube.
- **FR-005**: Si la nube falla, la app DEBE seguir funcionando y mostrar que hay cambios pendientes.
- **FR-006**: Los espectadores DEBEN recibir los cambios en 20 segundos o menos, sin transferir el torneo si no cambió.

## Success Criteria
- **SC-001**: Un resultado aparece en otro dispositivo en 20 segundos o menos.
- **SC-002**: Ningún cambio se pierde en silencio en pruebas de conflicto.
- **SC-003**: Funciona dentro del plan gratuito del proveedor.
