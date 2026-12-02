---
id: TC-880
type: test
title: "Fin de la senda: abandono con un caído, lápida y escena de derrota"
status: vigente
tags: [test, error-path, nivel-e2e, senda, exp-arte, fin]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-880 — Fin de la senda: abandono con un caído, lápida y escena de derrota

- **Tipo:** alternativo
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda en marcha con un caído (`conMuerta`).
- **Pasos:** Abandonar la senda y confirmar.
- **Resultado esperado:** Fondo `escena-fin-derrota`; el caído con `objeto-lapida` en la escena y su epitafio; sin estandarte de victoria.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-880/` (fin-caido.png).
