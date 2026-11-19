---
id: TC-574
type: test
title: "runSenda sin el desbloqueo devuelve el error de createRun"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-ascension.test.ts]
---

# TC-574 — runSenda sin el desbloqueo devuelve el error de createRun

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6, BRIEF-S §7 R3)
- **Datos de prueba:** «Los Errantes» con ascensión 5 sin el desbloqueo `errantes`; «Los Noctámbulos» sin desbloqueos; «Los Errantes» con ascensión 5 sin `ascension_5`.
- **Pasos:** llamar a runSenda con «cauto» en cada caso.
- **Resultado esperado:** runSenda no lanza y devuelve `run: null`, sin batallas ni acciones, con el código de createRun: `COMPANIA_BLOQUEADA` sin el desbloqueo de la compañía y `ASCENSION_BLOQUEADA` sin el de la ascensión.
- **Evidencia:** `tests/evidence/<fecha>/TC-574/sin-desbloqueo.json`.
