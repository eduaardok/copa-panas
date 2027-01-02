# Feature Specification: Elegir el equipo de una lista

**Feature Branch**: `mejoras-post-rediseno` | **Created**: 2027-01-02 | **Status**: En curso
**Alcance**: versión pública, pantalla de preparación.

## Por qué

El campo de equipo usaba la lista del navegador. No se notaba que existía, en el celular casi no se ve y exige escribir las tildes. Sin lista propia en el torneo no sugería nada.

## Escenarios

1. **Given** el campo vacío, **When** se toca, **Then** aparecen todos los equipos del torneo.
2. **Given** "belgica" o "croasia", **When** se escribe, **Then** se ofrecen Bélgica y Croacia.
3. **Given** un equipo que no está en la lista, **When** se escribe, **Then** se acepta tal cual.
4. **Given** un torneo sin lista de equipos, **When** se escribe, **Then** se sugieren los de las plantillas incluidas.

## Requisitos

- **FR-001**: La búsqueda DEBE ignorar tildes y mayúsculas, y tolerar errores pequeños.
- **FR-002**: Elegir DEBE poder hacerse al tacto, con ratón y con teclado. Cada opción mide al menos 44 px.
- **FR-003**: La lista DEBE anunciarse a los lectores de pantalla como lista de opciones.
- **FR-004**: NO DEBE impedir escribir un nombre propio.

## Criterios de éxito

- **SC-001**: Se elige un equipo con dos toques y sin escribir.
