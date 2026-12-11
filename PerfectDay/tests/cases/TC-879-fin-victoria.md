---
id: TC-879
type: test
title: "Fin de la senda: victoria con pedestal, estandarte y alba"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, fin]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-879 — Fin de la senda: victoria con pedestal, estandarte y alba

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Batalla contra el jefe final ya ganada (`jefeFinalGanado`).
- **Pasos:** Resolver la batalla y continuar hasta el fin de la senda.
- **Resultado esperado:** Fondo `escena-fin-victoria`; el héroe MVP de pie sobre `objeto-pedestal-mvp` con su aro; la compañía superviviente en proporción con `objeto-estandarte-victoria` a su lado.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-879/` (fin-victoria.png).
