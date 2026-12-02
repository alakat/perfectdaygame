---
id: TC-875
type: test
title: "Victoria y botín: compañía con aros y cofre"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, victoria]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-875 — Victoria y botín: compañía con aros y cofre

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Batalla ya terminada con victoria y un caído (`batallaTerminada`).
- **Pasos:** Llegar a «Tras la batalla»; elegir la primera carta del botín.
- **Resultado esperado:** La compañía aparece en fila con sus sprites PNG proporcionados y el aro de su rango; el caído con `objeto-lapida`; el cofre cerrado asoma sobre la ventana del botín y se abre al elegir.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-875/` (victoria-botin.png, botin-elegido.png).
