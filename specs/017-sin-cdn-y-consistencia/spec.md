# Feature Specification: App actual sin CDN de estilos e iconos, y consistencia visual

**Feature Branch**: `mejoras-post-rediseno` | **Created**: 2027-01-02 | **Status**: En curso
**Alcance**: app actual. Solo aspecto y forma de cargar; no hay funciones nuevas.

## Por qué

La app actual tomaba los iconos de Font Awesome y el acomodo de Tailwind desde dos CDN. El segundo no está pensado para producción, y los iconos no tenían la forma del sistema "Camiseta".

## Requisitos

- **FR-001**: Los iconos DEBEN ser SVG propios, macizos y con cortes de 10 grados. Los que existen en la versión pública usan el mismo dibujo.
- **FR-002**: `index.html` NO DEBE cargar Tailwind ni Font Awesome. El acomodo vive en `styles.css`.
- **FR-003**: Quitar Tailwind NO DEBE cambiar el aspecto de ninguna pantalla a 320, 390, 768 y 1280 px, en los dos temas.
- **FR-004**: La app DEBE seguir abriendo con `file://` y funcionando sin conexión.
- **FR-005**: Las pestañas de grupo y de ronda DEBEN ser el mismo componente. El responsable elige la forma.
- **FR-006**: La pantalla del campeón DEBE aprovechar su espacio con datos del torneo. El responsable elige la propuesta.
- **FR-007**: Las pruebas DEBEN correr solas en GitHub en cada push y cada PR.

## Criterios de éxito

- **SC-001**: La comparación de estilos calculados antes y después de quitar Tailwind no muestra diferencias visibles.
- **SC-002**: Ninguna petición sale hacia `cdn.tailwindcss.com` ni `cdnjs.cloudflare.com`.
