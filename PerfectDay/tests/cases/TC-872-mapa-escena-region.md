---
id: TC-872
type: test
title: "Mapa de la senda con la escena de su región"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, mapa]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-872 — Mapa de la senda con la escena de su región

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda nueva con 3 plazas en el acto 1 y, para los actos 2 y 3, con el jefe del acto anterior vencido (`visitadas`).
- **Pasos:** Abrir el mapa en cada acto; seleccionar una parada elegible en el acto 1.
- **Resultado esperado:** El relieve es `escena-mapa-marca`, `escena-mapa-paso` o `escena-mapa-ciudadela` según el acto, con el grafo sobre la pradera de la isla y las paradas sobre `objeto-peana-parada`; la ventana de la parada sigue funcionando.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-872/` (mapa-marca.png, mapa-paso.png, mapa-ciudadela.png, mapa-parada.png).
