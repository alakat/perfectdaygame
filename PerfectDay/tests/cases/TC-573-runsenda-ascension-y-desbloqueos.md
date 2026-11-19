---
id: TC-573
type: test
title: "runSenda con ascensión y desbloqueos"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-ascension.test.ts]
---

# TC-573 — runSenda con ascensión y desbloqueos

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6, BRIEF-S §7 R3)
- **Datos de prueba:** senda.json real; compañía «Los Errantes»; ascensión 5; desbloqueos `errantes` y `ascension_5`; semillas 1 a 10.
- **Pasos:** jugar 10 sendas completas con cada jugador automático (`aleatorio`, `cauto`, `codicioso`) con runSenda.
- **Resultado esperado:** todas terminan (fase `fin`) con `error: null`, con ascensión 5 y la compañía «Los Errantes», sin elegir nunca `abandonar`.
- **Evidencia:** `tests/evidence/<fecha>/TC-573/ascension-5-errantes.json`.
