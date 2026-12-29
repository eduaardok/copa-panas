# Hoja de ruta de specs

**Estado**: propuesta, pendiente de aprobación. Los números son orientativos; cada spec se escribe
cuando la anterior haya aclarado lo que necesita.

| Orden | Spec | Resultado para el usuario | Depende de |
|---|---|---|---|
| 008 | Integridad de torneos en la app actual | Los torneos impares y las correcciones funcionan. | — |
| 009 | Base de la versión pública | Un torneo completo en la app nueva, sin conexión, con el flujo actual. | 008 |
| 010 | Mis torneos | Crear, abrir, archivar y borrar varios torneos; importar los de la app actual. | 009 |
| 011 | Plantillas y personalización | Renombrar plantillas conservando su formato; editar equipos, colores y logo; crear plantillas propias. | 010 |
| 012 | Formatos y reglas | Liga, solo eliminación, puntaje y desempates configurables. | 011 |
| 013 | Torneos compartidos | Enlace público para seguir y enlace secreto para editar. | 010 |
| 014 | Lanzamiento público | Aviso de privacidad, límites de uso, accesibilidad, dominio y reemplazo de la app actual. | 009 a 013 |

La 013 no depende de la 012: compartir puede adelantarse a los formatos nuevos.
