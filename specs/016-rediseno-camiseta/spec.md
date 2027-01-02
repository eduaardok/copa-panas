# Feature Specification: Rediseño "Camiseta"

**Feature Branch**: `rediseno-visual` | **Created**: 2027-01-02 | **Status**: Aprobada por el responsable a partir de tres direcciones visuales
**Alcance**: las dos versiones. En la app actual cambia solo el aspecto: no hay funciones nuevas.

## Por qué

La app no se reconocía como Copa Panas: la cabecera tomaba el azul de una plantilla, la letra era la de cualquier producto y todo iba en tarjetas iguales. Los colores de la marca son amarillo y negro.

## Decisiones del responsable

| Tema | Decisión |
|---|---|
| Personalidad | Camiseta de fútbol: bloques amarillos, dorsales grandes y cortes con la inclinación del logo |
| Paleta | Amarillo y negro. Fondo negro en el tema oscuro y blanco en el claro |
| Letra | Saira: inclinada y gruesa en títulos, recta en el texto |
| Densidad | Mixta: el partido que sigue grande, listas y tablas compactas |
| Iconos | Propios, macizos e inclinados. La app actual conserva Font Awesome |
| Movimiento | Tres momentos: marcador, sorteo y campeón |
| Colores del torneo | Solo en su escudo, las franjas de la cabecera y el campeón |

## User Scenarios & Testing

1. **Given** cualquier torneo, **When** se abre, **Then** la cabecera es amarilla con texto negro, sea cual sea su color.
2. **Given** un torneo con colores propios, **Then** se ven en su escudo, en las franjas de la cabecera y en la pantalla del campeón.
3. **Given** un grupo con partidos pendientes a 390x844, **Then** el botón "Anotar resultado" del que sigue se ve sin desplazarse.
4. **Given** el movimiento reducido activado, **Then** marcador, sorteo y campeón aparecen sin desplazarse.
5. **Given** un nombre de 40 caracteres a 320 px, **Then** no hay desplazamiento lateral.

## Requirements

- **FR-001**: El amarillo `#fac21e` nunca se usa como texto sobre blanco (contraste 1,6). Sobre amarillo, el texto es negro (11,9).
- **FR-002**: Todo texto llega a 4,5:1 en los dos temas y con cualquier color de torneo.
- **FR-003**: Las dos versiones usan los mismos valores de color, letra, espacio, radio y movimiento.
- **FR-004**: Saira se sirve desde la propia app en la versión pública. En la app actual llega de Google Fonts, como las anteriores, y queda guardada para usarla sin conexión.
- **FR-005**: Ningún flujo, dato guardado ni archivo exportado cambia.
- **FR-006**: El foco de teclado se ve en todos los controles, también en los inclinados.
- **FR-007**: Los controles miden al menos 44 px.
- **FR-008**: La app actual deja de bloquear el zoom y sus campos de goles llevan etiqueta.
- **FR-009**: Solo se animan `transform`, `opacity` y `clip-path`. Lo que se usa a cada rato no pasa de 200 ms.

Reemplaza de la spec 015: FR-012 (placa oscura), FR-013 (principal en la cabecera) y FR-015 (Bebas Neue).

## Success Criteria

- **SC-001**: Las pruebas existentes pasan y una nueva revisa el contraste de los dos temas.
- **SC-002**: A 320, 390, 768 y 1280 px no hay desplazamiento lateral.
