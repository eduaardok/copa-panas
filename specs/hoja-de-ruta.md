# Hoja de ruta de specs

**Estado**: 008 a 013 y 015 implementadas en local. La 014 está desplegada en prueba; faltan los teléfonos reales y el aviso en la app actual.

| Orden | Spec | Resultado para el usuario | Depende de |
|---|---|---|---|
| 008 | Integridad de torneos en la app actual | Los torneos impares y las correcciones funcionan. | — |
| 009 | Base de la versión pública | Un torneo completo en la app nueva, sin conexión, con el flujo actual. | 008 |
| 010 | Mis torneos | Crear, abrir, archivar y borrar varios torneos; importar los de la app actual. | 009 |
| 011 | Plantillas y personalización | Renombrar plantillas conservando su formato; editar equipos, colores y logo; crear plantillas propias. | 010 |
| 012 | Formatos y reglas | Liga, solo eliminación, puntaje y desempates configurables. | 011 |
| 013 | Torneos compartidos | Enlace público para seguir y enlace secreto para editar. | 010 |
| 014 | Lanzamiento público | Aviso de privacidad, límites de uso, accesibilidad, dominio y reemplazo de la app actual. | 009 a 013 |
| 015 | Rediseño visual y de uso | Anotar más rápido, preparar por pasos y una identidad más clara y accesible. | 009 a 013 |
| 016 | Rediseño "Camiseta" | Las dos versiones comparten una identidad amarilla y negra. | 015 |
| 017 | App actual sin CDN y consistencia | Iconos y acomodo propios, un solo tipo de pestañas y pruebas automáticas en GitHub. | 016 |
| 018 | Elegir el equipo de una lista | El campo de equipo de la versión pública sugiere y deja escribir. | 012 |

La 013 no depende de la 012: compartir puede adelantarse a los formatos nuevos.
