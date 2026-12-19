---
id: TC-1422
type: test
title: "Bots e informe de balance sin plazo ni vigilia"
status: vigente
tags: [test, happy-path, nivel-integracion, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [packages/senda/test/bots-sin-plazo.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1422 — Bots e informe de balance sin plazo ni vigilia

- **Tipo:** camino feliz
- **Nivel:** integración (Vitest, runSenda)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real; política «cauto» con La Guardia; semillas 1 a 20. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** Jugar 20 sendas con `runSenda`; resumirlas con `resumirSenda`; construir el informe y su Markdown.
- **Resultado esperado:** Las 20 sendas terminan sin error; los resúmenes no tienen `plazo`, `tramosVigilia` ni `conRecargo`; la configuración del informe no tiene `plazo`; el Markdown no nombra plazo, vigilia ni recargo.
- **Evidencia:** `tests/evidence/<fecha>/TC-1422/` (informe-cauto-20.md, sendas-cauto-20.json).
