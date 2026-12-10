---
id: TC-882
type: test
title: "Despliegue con sprites PNG: compañía azul y rival rojo"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, despliegue]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086, DEC-121]
---

# TC-882 — Despliegue con sprites PNG: compañía azul y rival rojo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda en el despliegue de la primera batalla con 3 plazas.
- **Pasos:** Abrir el despliegue.
- **Resultado esperado:** Las unidades de la compañía son PNG con tela azul y las rivales con tela roja; la reserva lleva el aro de su rango. Se comprueban los sprites visibles: desde [[DEC-121]] la cabecera lleva el sprite de cada unidad, oculto fuera de la batalla.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-882/` (despliegue.png).
