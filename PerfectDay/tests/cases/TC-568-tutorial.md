---
id: TC-568
type: test
title: "La sugerencia del tutorial aparece sin progreso y no con el tutorial completo"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-052, DEC-054]
---

# TC-568 — La sugerencia del tutorial aparece sin progreso y no con el tutorial completo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** sin progreso del tutorial; después `perfectday.tutorial.v1` con todas las lecciones de LESSONS. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** abrir La Senda; marcar el tutorial completo; volver a abrirla.
- **Resultado esperado:** sin progreso se sugiere el tutorial jugable con un enlace a él; con todas las lecciones no aparece.
- **Evidencia:** `tests/evidence/<fecha>/TC-568/`: `01-sugerencia-sin-progreso.png`, `02-sin-sugerencia-con-el-tutorial-completo.png`.
