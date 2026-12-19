---
id: TC-1426
type: test
title: "Mercado y sorteos al azar solo de Tier C y B"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, ESP-015]
  implemented_by: [packages/senda/test/market.test.ts, packages/senda/test/relics.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1426 — Mercado y sorteos al azar solo de Tier C y B

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]] y [[ESP-015]] §9.
- **Datos de prueba:** Configuraciones con reliquias de Tier C, B, A, S y de encargo; 200 semillas. Dataset: [[DS-OLA7]].
- **Pasos:** Entrar en un mercado y resolver una opción «reliquia azar» en 200 semillas; consultar relicPool; probar una opción cuando solo quedan A y de encargo.
- **Resultado esperado:** El mercado y el azar solo dan reliquias de Tier C y B, sin encargo ni las ya tenidas; con solo A/S/encargo la opción no está disponible (SIN_RELIQUIAS); relicPool filtra clase, Tier y tenidas.
- **Evidencia:** `tests/evidence/<fecha>/TC-1426/` (mercado-por-tier.json, sorteo-reliquia-azar.json).
