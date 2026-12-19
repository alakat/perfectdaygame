---
id: TC-562
type: test
title: "Empezar con ascensión 1 la muestra en la cabecera y en el guardado"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-562 — Empezar con ascensión 1 la muestra en la cabecera y en el guardado

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** crónica con el desbloqueo que otorga la ascensión 1; semilla 88. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** senda nueva; elegir ascensión 1; elegir compañía.
- **Resultado esperado:** la cabecera muestra la ascensión 1 y los tramos hasta el plazo de deadline() con ascensión 1, anteriores al de la ascensión 0; el guardado lleva `ascension: 1`.
- **Evidencia:** `tests/evidence/<fecha>/TC-562/`: `01-ascension-elegida.png`, `02-cabecera-con-ascension.png`.
- **Cambio (DEC-137):** la ascensión 1 ya no adelanta el plazo (sube `rivales.escaladoPorDia`); la cabecera enseña su nombre y no hay plazo.
