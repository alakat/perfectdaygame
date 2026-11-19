---
id: TC-538
type: test
title: "Humo de la configuración calibrada de la senda completa"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-humo.test.ts]
---

# TC-538 — Humo de la configuración calibrada de la senda completa

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** senda.json real (el calibrado); semillas 1 a 20 por compañía inicial.
- **Pasos:** jugar 20 sendas completas de «cauto» por compañía con runSenda.
- **Resultado esperado:** ninguna senda tiene error y todas terminan; el reloj final es mayor que el inicial; menos de un 1 % de batallas atascadas. No comprueba porcentajes de victoria.
- **Evidencia:** `tests/evidence/<fecha>/TC-538/humo.json`.
