---
id: TC-892
type: test
title: "Atajos P y H sin abrir el menú «Ajustes»"
status: vigente
tags: [test, alternativo, nivel-e2e, combate, exp-cartucho, ajustes, teclado]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-menu.spec.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-086, DEC-077, DEC-042]
---

# TC-892 — Atajos P y H sin abrir el menú «Ajustes»

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] §7 (atajos de teclado, [[DEC-077]] U3-01): aunque los conmutadores vivan en el menú «Ajustes», la tecla P conmuta la zona de peligro y la H abre la leyenda sin abrirlo.
- **Datos de prueba:** Ninguno inyectado: práctica `semilla=7`, 1600×900.
- **Pasos:** Pulsar P → abrir el menú y comprobar el estado del conmutador → cerrar → P → H.
- **Resultado esperado:** Con P la zona de peligro se enciende (tablero `data-zona-peligro="true"` y leyenda del peligro visible) sin que aparezca `ajustes-menu`; al abrir el menú, el conmutador `zona-peligro` está pulsado; otra P la apaga; H abre la leyenda de iconos sin el menú.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-892/` (01-zona-con-p-sin-menu.png, 02-leyenda-con-h-sin-menu.png).
