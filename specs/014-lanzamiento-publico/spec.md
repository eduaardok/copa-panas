# Feature Specification: Lanzamiento público

**Feature Branch**: `009-version-publica` | **Created**: 2026-12-29 | **Status**: Desplegada en prueba en https://copa-panas.edok.workers.dev

## User Scenarios & Testing
1. **Given** la dirección pública, **When** alguien la abre, **Then** puede crear, jugar y compartir un torneo.
2. **Given** una persona con torneos en la app anterior, **When** se anuncia el cambio, **Then** la app anterior le explica cómo exportarlos.

## Requirements
- **FR-001**: Aviso de privacidad accesible desde Ajustes, coherente con lo que hace la app.
- **FR-002**: Límites de tamaño, frecuencia y conservación activos en el servidor.
- **FR-003**: La app anterior sigue publicada hasta que el responsable confirme la nueva en teléfonos reales.
- **FR-004**: Antes del cambio, la app anterior DEBE avisar cómo exportar (constitución, Transición de v1).

## Lista de lanzamiento
- [x] Aviso de privacidad, límites, borrado a los 180 días y cabeceras de seguridad
- [x] Ensayo de despliegue sin publicar (`wrangler deploy --dry-run`)
- [x] Crear la cuenta de alojamiento y la base de datos
- [x] Publicar y comprobar compartir entre navegadores
- [ ] Comprobar compartir entre dos teléfonos (responsable)
- [ ] Probar en iPhone con iOS 15 o posterior y en Android
- [x] Decidir la dirección: `copa-panas.edok.workers.dev`
- [ ] Publicar en la app anterior el aviso para exportar, con la dirección nueva
