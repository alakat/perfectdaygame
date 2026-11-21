---
id: TC-528
type: test
title: "Día perfecto: aviso al cruzar el alba y fin con los días perfectos"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054]
---

# TC-528 — Día perfecto: aviso al cruzar el alba y fin con los días perfectos

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda en el mapa un tramo antes del alba del día 2, con el día 1 en condiciones (`diaPerfecto.batallas` batallas ganadas y ninguna baja) y sin malos encuentros. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** marchar a la primera parada (confirmando la marcha nocturna si tiene riesgo); cerrar el aviso; abandonar la senda.
- **Resultado esperado:** al cruzar el alba aparece el aviso de día perfecto con las provisiones de `diaPerfecto.provisiones` y la cabecera las suma; el fin muestra los días perfectos de runScore, los días cerrados y que no fue senda perfecta.
- **Evidencia:** `tests/evidence/<fecha>/TC-528/`: `01-antes-del-alba.png`, `02-aviso-de-dia-perfecto.png`, `03-fin-con-los-dias-perfectos.png`.
