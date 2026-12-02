---
id: TC-871
type: test
title: "Elegir compañía con sprites PNG proporcionados"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, compania]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-871 — Elegir compañía con sprites PNG proporcionados

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** `?modo=senda&semilla=438271` con la crónica completa (todas las compañías visibles).
- **Pasos:** Pulsar «Nueva senda»; comprobar los sprites de cada compañía.
- **Resultado esperado:** Cada compañía muestra sus unidades con la PNG azul a media escala exacta (48 px para el Soldado) y en proporción entre ellas (el Goliat más alto).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-871/` (elegir-compania.png).
