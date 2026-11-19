---
id: TC-480
type: test
title: "Humo de la configuración calibrada"
status: obsoleto
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-humo.test.ts]
  related: [DEC-055]
---

# TC-480 — Humo de la configuración calibrada

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** senda.json real (el calibrado); semillas 1 a 30 por compañía inicial.
- **Pasos:** jugar 30 sendas de «cauto» por compañía con runSenda.
- **Resultado esperado:** ninguna senda tiene error; el reloj final de todas es mayor que el inicial; menos de un 1 % de batallas atascadas. No comprueba porcentajes de victoria.
- **Sustituido en R2** por [[TC-538]] (20 sendas completas de tres actos por compañía): el test se quitó de `bots-humo.test.ts`.
- **Evidencia:** `tests/evidence/<fecha>/TC-480/humo.json`.
