# Implementation Plan: Integridad de torneos en la app actual

**Branch**: `008-integridad-torneos-v1` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

La llave deja de avanzar por pasos sueltos. Una función pura del motor, `reconstruirCuadro`, recibe
los cruces de la primera ronda y los partidos existentes y devuelve el cuadro completo coherente:
rondas, pases directos, campeón y qué resultados se perderían. La interfaz la usa para **previsualizar**
una corrección y para **aplicarla**, así que el aviso y el cambio real no pueden diferir.
La validación de archivos y de datos guardados comparte una sola función pura.

## Technical Context

**Language/Version**: JavaScript ES2020, sin compilación
**Primary Dependencies**: ninguna nueva
**Storage**: `localStorage` (`torneo_data`, `jugadores_conocidos`), mismo número de versión de esquema
**Testing**: `node --test` (Node ≥ 20, solo desarrollo, sin dependencias) y recorrido en navegador
**Target Platform**: Chrome Android, Safari iOS 15+, navegadores de escritorio, `file://`
**Project Type**: app web estática
**Constraints**: sin conexión tras la primera carga; sin código específico de competición en el motor
**Scale/Scope**: 4 a 32 participantes, un torneo activo

## Constitution Check

| Regla | Cumplimiento |
|---|---|
| I, local primero | Sin red nueva. |
| II, motor puro con pruebas | Lógica nueva en `motor.js`; casos en `tests/casos-motor.mjs`, reutilizables. |
| V y D8, integridad | `reconstruirCuadro` + confirmación previa. |
| VI, accesibilidad | Diálogo nuevo con foco, Escape y botones reales. Sin emojis. |
| VII, datos no confiables | `validacion.js` antes de tocar el estado; identificadores restringidos y escapados. |
| D9, pases directos | `proponerCruces`. Excepción documentada: torneos antiguos con rondas impares usan un pase en rondas posteriores. |
| Transición v1 | Sin funciones nuevas ni compilación. |

## Project Structure

```text
motor.js            + reconstruirCuadro, proponerCruces, validarCruces, repartirEnGrupos; desempate
validacion.js       nuevo: validarTorneo y migración de esquemas antiguos (puro)
app.js              usa lo anterior; diálogo de opciones; preparación; aviso de versión
index.html          diálogo, aviso de versión, script nuevo
styles.css          estilos de pase directo, diálogo y aviso
sw.js               caché con huella del contenido y activación solicitada
tests/              casos-motor.mjs, motor.test.mjs, validacion.test.mjs, sw.test.mjs, cargar.mjs
```

## Decisions

- **Posición explícita**: cada cruce guarda `ronda` y `posicion`; el ganador de la posición *p* pasa a
  la posición ⌊p/2⌋. Los torneos antiguos la obtienen del orden en que se guardaron.
- **Pase directo**: cruce con `visitanteId: null` y sin partidos. No altera los contadores de partidos.
- **Orden del cuadro**: siembra estándar (1 contra último, extremos opuestos para 1 y 2).
- **Desempate de tabla**: minitabla con los partidos entre todos los empatados; reemplaza un comparador
  de pares que no era transitivo.
- **Caché**: el nombre incluye una huella del contenido. Una prueba falla si cambia un archivo y no la
  huella, que es el fallo que dejó sin actualizar a los usuarios.
- **Datos ilegibles**: no se borran ni se sobrescriben hasta que la persona lo decida.
