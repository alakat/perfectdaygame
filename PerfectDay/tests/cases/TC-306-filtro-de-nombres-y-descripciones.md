---
id: TC-306
type: test
title: "El filtro de nombres y descripciones rechaza palabras de la lista"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-017, REQ-023]
  depends_on: [DS-007]
  related: [DEC-037]
---

# TC-306 — El filtro de nombres y descripciones rechaza palabras de la lista

- **Tipo:** camino feliz y camino de error
- **Nivel:** unitario (Vitest: packages/content/src/pointBuy.test.ts)
- **Trazabilidad:** [[HU-017]], [[REQ-023]] · [[DEC-037]] · [[ESP-006]]
- **Datos de prueba:** `unit-bundle-nombre-prohibido.json`; lista `packages/content/data/name-filter.json`. Data sets: [[DS-007]].
- **Pasos:** `blockedWord` sobre textos limpios y con cifras; `validateUnitBundle` del paquete.
- **Resultado esperado (camino feliz):** «Ballestero del norte» y el paquete válido pasan.
- **Resultado esperado (camino de error):** «M1erda» y «superGILIPOLLAS» se detectan; el paquete da `TEXTO_NO_PERMITIDO` en `unit.name` y `unit.description`.
- **Evidencia:** `tests/evidence/<fecha>/TC-306/` (`nombre-prohibido.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
