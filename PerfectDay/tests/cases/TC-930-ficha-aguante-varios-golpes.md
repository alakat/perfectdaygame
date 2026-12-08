---
id: TC-930
type: test
title: "Ficha: «Aguante ante un rival tipo» con quién golpea, arma, acierto, daño sobre los PV máximos y golpes para derribarla"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, senda, p-05]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/ui/senda/Compania.tsx]
  related: [DEC-079, DEC-018, DEC-006, DEC-086]
---

# TC-930 — Ficha: «Aguante ante un rival tipo» con quién golpea, arma, acierto, daño sobre los PV máximos y golpes para derribarla

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1366×768)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; pendiente P-05 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda nueva (semilla 20261119, «guardia») con la primera unidad recia: VIT 9, RES 3 y 900 PV, para que aguante varios golpes del rival tipo.
- **Pasos:** Abrir la ficha de esa unidad desde la cabecera y leer la nota.
- **Resultado esperado:** Título «Aguante ante un rival tipo»; texto «Un Soldado enemigo de rango 1 con Espada acertaría a esta unidad el X % de las veces y le quitaría de media Y de sus N PV por golpe (unos K golpes para derribarla)», idéntico al que componen `serAcertada` + `textoAguante` con el núcleo; N = PV máximos (`unitMaxPv`) y K = `hitsToKill`. Ya no aparece «Al defenderse».
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-930/01-aguante-varios-golpes.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-930-01-aguante-varios-golpes.png`.
