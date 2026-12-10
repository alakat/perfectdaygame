---
id: TC-1403
type: test
title: "Quién cuenta ya como participante durante la batalla (unitario)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [packages/senda/test/ola6-hallazgos.test.ts, packages/senda/src/battle.ts]
  related: [DEC-066]
---

# TC-1403 — Quién cuenta ya como participante durante la batalla (unitario)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** primera parada desplegada (semilla 5); golpes fabricados con `strike`.
- **Pasos:** `battleParticipants` sin eventos, con un ataque propio, con un ataque rival y con participantes de un asalto anterior; resolver la batalla.
- **Resultado esperado:** cuenta quien ataca y quien recibe un ataque rival; las de asaltos anteriores siguen contando; cobran experiencia exactamente las participantes.
- **Evidencia:** salida de Vitest (`tests/results/unit.json`).
