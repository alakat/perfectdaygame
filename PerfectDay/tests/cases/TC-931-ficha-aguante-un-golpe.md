---
id: TC-931
type: test
title: "Ficha: si el rival tipo hace más daño medio que sus PV, la nota dice que la derribaría de un solo golpe"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, senda, p-05]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/ui/senda/Compania.tsx]
  related: [DEC-079, DEC-083, DEC-086]
---

# TC-931 — Ficha: si el rival tipo hace más daño medio que sus PV, la nota dice que la derribaría de un solo golpe

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1366×768)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; pendiente P-05 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda nueva por defecto: la primera unidad cuyo daño medio recibido del rival tipo supera sus PV (`hitsToKill` = 1).
- **Pasos:** Abrir su ficha y leer la nota.
- **Resultado esperado:** «… le quitaría de media Y PV por golpe, más que sus N PV: la derribaría de un solo golpe.» con el acierto del núcleo (100 %).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-931/01-aguante-un-golpe.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-931-01-aguante-un-golpe.png`.
