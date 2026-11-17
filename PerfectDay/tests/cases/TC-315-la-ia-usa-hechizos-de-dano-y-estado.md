---
id: TC-315
type: test
title: "La IA lanza el proyectil mágico del mago y un hechizo de estado cuando no puede golpear"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-010, HU-030, REQ-010, REQ-041]
  related: [DEC-038]
---

# TC-315 — La IA lanza el proyectil mágico del mago y un hechizo de estado cuando no puede golpear

- **Tipo:** camino feliz y camino de error
- **Nivel:** unitario (Vitest: packages/ai/test/duel.test.ts)
- **Trazabilidad:** [[HU-010]], [[HU-030]], [[REQ-010]], [[REQ-041]] · [[DEC-038]] · [[ESP-006]]
- **Datos de prueba:** Mago y soldado contra arquero y soldado (semillas 1..5); mago con `spell.paralyze` a distancia 2 de un soldado (semilla 7).
- **Pasos:** Simular las partidas; elegir la intención del mago.
- **Resultado esperado (camino feliz):** Todas las partidas terminan y los lanzamientos son de `spell.magic_missile` (T4.4: el mago ya no lleva dos dagas).
- **Resultado esperado (camino de error):** Sin enemigo al alcance de un arma, la IA elige `Cast spell.paralyze` sobre el soldado; con un arma o hechizo de daño disponible, el de estado no se prefiere.
- **Evidencia:** `tests/evidence/<fecha>/TC-315/` (`partidas-con-mago.json`, `intencion-paralisis.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
