---
id: TC-564
type: test
title: "Dos entradas el mismo día dan la misma senda"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-564 — Dos entradas el mismo día dan la misma senda

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** `?modo=senda&dia=2026-11-19`; la semilla esperada la da createRun con ese día. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** entrar en la senda del día, elegir compañía y abandonar; volver a entrar por la misma dirección; volver al inicio.
- **Resultado esperado:** las dos sendas tienen la semilla del día, las mismas paradas y la misma compañía; el inicio muestra la mejor puntuación del día (runScore).
- **Evidencia:** `tests/evidence/<fecha>/TC-564/`: `01-primera-entrada.png`, `02-segunda-entrada-misma-senda.png`, `03-mejor-puntuacion-del-dia.png`.
