---
id: TC-1105
type: test
title: "Crónica de la senda parada a parada desde el núcleo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, cronica, p-12]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [packages/senda/test/ola4-cronica.test.ts, packages/senda/src/chronicle.ts]
  related: [DEC-111, DEC-079]
---

# TC-1105 — Crónica de la senda parada a parada desde el núcleo

- **Tipo:** camino feliz y su error (senda en curso)
- **Nivel:** unitario (Vitest, packages/senda)
- **Historia de usuario o requisito:** P-12 de `okf/plan/PENDIENTES-exp-cartucho.md`.
- **Datos de prueba:** Sendas jugadas por los jugadores automáticos (`runSenda`, políticas cauto y codicioso, semillas 3-23).
- **Pasos:** `sendaChronicle(ctx, run)` sobre sendas terminadas y sobre una en curso.
- **Resultado esperado:** Una parada por `paradaVisitada`, una batalla por `batallaResuelta` con su rival; unidades = compañía + caídas con nombre y unidad de catálogo; compras, botín, opciones y campamento con nombre (sin ids internos); desglose igual a `runScore`; una senda en curso lanza «en curso».
- **Evidencia:** `tests/evidence/<fecha>/TC-1105/cronica-seed-7.json`.
