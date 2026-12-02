---
id: TC-881
type: test
title: "Iconos de interfaz en PNG y ninguno sin resolver"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, iconos]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-881 — Iconos de interfaz en PNG y ninguno sin resolver

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda nueva con 3 plazas, en el mapa.
- **Pasos:** Contar los iconos PNG y los genéricos de la pantalla.
- **Resultado esperado:** Más de 5 iconos se pintan con su PNG y ninguno cae al icono genérico; los iconos oscuros llevan un contorno claro para leerse sobre el azul marino.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-881/` (iconos-mapa.png).
