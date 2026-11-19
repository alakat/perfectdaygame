---
id: TC-555
type: test
title: "Una quinta acción aparece desactivada con su motivo"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-construccion.spec.ts]
  related: [DEC-057]
---

# TC-555 — Una quinta acción aparece desactivada con su motivo

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** mercado que vende una enseñanza de arma o hechizo, con u1 llevada a `ensenanzas.accionesMax` acciones con armas del catálogo. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; pulsar comprar la enseñanza; abrir la ficha de u1.
- **Resultado esperado:** u1 aparece desactivada con el motivo ACCIONES_MAXIMAS y su cuenta de acciones; las unidades válidas según legalActions se pueden elegir; la ficha cuenta el máximo.
- **Evidencia:** `tests/evidence/<fecha>/TC-555/`: `01-quinta-accion-desactivada.png`, `02-ficha-con-el-maximo.png`.
