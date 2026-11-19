---
id: TC-576
type: test
title: "Humo de la configuración definitiva con las seis compañías"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-humo-r3.test.ts]
---

# TC-576 — Humo de la configuración definitiva con las seis compañías

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6, BRIEF-S §7 R3)
- **Datos de prueba:** senda.json real (el definitivo de R3); las seis compañías con todos los desbloqueos; semillas 1 a 20 en la ascensión 0 y 1 a 5 en la ascensión 5.
- **Pasos:** jugar con «cauto» 20 sendas completas por compañía en la ascensión 0 y 5 en la ascensión 5 con runSenda.
- **Resultado esperado:** ninguna senda tiene error y todas terminan; el reloj final es mayor que el inicial; menos de un 1 % de batallas atascadas. No comprueba porcentajes de victoria.
- **Evidencia:** `tests/evidence/<fecha>/TC-576/humo.json`.
