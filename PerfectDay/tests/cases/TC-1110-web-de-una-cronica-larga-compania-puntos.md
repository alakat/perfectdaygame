---
id: TC-1110
type: test
title: "Web de una crónica larga: compañía, puntos desglosados y paradas con sus decisiones"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, cronica, p-12]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-cronica-web.spec.ts, apps/client/src/ui/senda/CronicaWeb.tsx]
  related: [DEC-111]
---

# TC-1110 — Web de una crónica larga: compañía, puntos desglosados y paradas con sus decisiones

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** P-12.
- **Datos de prueba:** La senda terminada con más paradas de las semillas 1-8 (codicioso).
- **Pasos:** Abrir `/cronica#<fragmento>` y bajar por la página.
- **Resultado esperado:** Tantas paradas como la crónica; cada unidad con su estado (viva o caída); el total de puntos; una línea por batalla con su rival; sin scroll horizontal.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1110/`; `okf/arte/exp-arte/o4-TC-1110-*.png` (cabecera, paradas y final a 1280 y 960).
