# Data Model: Integridad de torneos

Sin cambio de versión de esquema (`version: 2`): los campos nuevos son opcionales y derivables.

**Cruce** (`estado.cruces[]`): `id`, `ronda` (desde 0), `posicion` (desde 0), `localId`,
`visitanteId` (`null` = pase directo). Antes solo se guardaba la primera ronda; ahora todas.

**Partido de eliminación**: sin cambios. `leg` ausente equivale a 1. `penalGanadorId` (v1 original) se
convierte en `desempateGanadorId` con `desempateTipo: 'penales'`.

**Aviso**: `meta.avisoCuadro: true` indica que ya se avisó de un cuadro antiguo incoherente.

**Invariantes**
1. Cada clasificado aparece exactamente una vez en la ronda 0.
2. Los participantes de la ronda *r+1* son los ganadores de la ronda *r*.
3. `campeon` existe si y solo si la ronda de un cruce está resuelta; entonces `fase` es `finalizado`.
4. El desempate solo existe en el último partido de un cruce empatado en el global.
