---
id: TC-876
type: test
title: "Victoria con la compañía completa: proporciones entre minis"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, victoria]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-876 — Victoria con la compañía completa: proporciones entre minis

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Batalla terminada con victoria y la compañía llena (`companiaLlena`).
- **Pasos:** Llegar a «Tras la batalla» y medir el alto de cada sprite.
- **Resultado esperado:** Los sprites no miden todos lo mismo: el alto respeta `alto_final` (el Lancero sobresale del Soldado); lo que flota encima (+Experiencia, MVP) sube con las minis altas.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-876/` (victoria-muchas.png).
