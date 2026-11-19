---
id: TC-513
type: test
title: "Encrucijada: elegir una opción aplica sus efectos"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-513 — Encrucijada: elegir una opción aplica sus efectos

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** encrucijada «El desertor» (se busca la semilla en la que sale); resultado esperado con applyAction. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; leer texto, costes y efectos; elegir la primera opción disponible que no pide unidad.
- **Resultado esperado:** se ven el texto y el coste de cada opción; tras elegir, provisiones, reloj y compañía son los esperados.
- **Evidencia:** `tests/evidence/<fecha>/TC-513/`: `01-encrucijada-con-sus-opciones.png`, `02-efectos-aplicados.png`.
