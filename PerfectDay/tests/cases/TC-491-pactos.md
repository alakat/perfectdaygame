---
id: TC-491
type: test
title: "Pactos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/relics.test.ts]
---

# TC-491 — Pactos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** contexto lineal de prueba con a1e2p0 convertida en élite; compañía sin reliquias, con todas las reliquias o con todos los pactos menos uno.
- **Pasos:** ganar la élite y elegir del botín; intentar quitar un pacto con un encuentro.
- **Resultado esperado:** la oferta lleva recompensaElite reliquias y pactos y siempre alguna opción que no es pacto; sin reliquias se completa con botin.tabla; el pacto aplica ventaja y contrapartida; no se quita como maldición.
- **Evidencia:** `tests/evidence/<fecha>/TC-491/oferta-elite.json`.
