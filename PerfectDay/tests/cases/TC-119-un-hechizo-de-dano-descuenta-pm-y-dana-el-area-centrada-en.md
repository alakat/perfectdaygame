---
id: TC-119
type: test
title: "Un hechizo de daño descuenta PM y daña el área centrada en el objetivo"
status: vigente
tags: [test, hu, happy-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-010, REQ-010]
---

# TC-119 — Un hechizo de daño descuenta PM y daña el área centrada en el objetivo

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest: packages/rules-core/test/spells-victory.test.ts)
- **Historia de usuario:** [[HU-010]] — Lanzar un hechizo
- **Requisitos:** [[REQ-010]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Mago de prueba AM 3 (300 PM) con `spell.testBolt` (100 PM, área cruz radio 1) y dos enemigos AM 1 en el área; tiradas 0.9/0.5. Variante con `castUt: 14` en el hechizo.
- **Pasos:** Decidir Cast sobre la casilla central; repetir con el catálogo cuyo hechizo tiene `castUt` propio y comparar con `castCost`.
- **Resultado esperado:** PM 200; SpellCast con 200 PV a cada enemigo; la activación cuesta `rules.costs.cast` (8) sin `castUt` y `initiativeCost(14, INI)` con `castUt: 14` (ESP-006 T4.4).
- **Evidencia:** `tests/evidence/<fecha>/TC-119/vitest.log` (lo genera `tests/run_tests.py` a partir de `tests/results/unit.json`).
- **Estado:** implementado en F4 (carril S, 2026-11-17).
