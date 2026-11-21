---
id: TC-635
type: test
title: "Con muerte permanente, la unidad caída muere: se ve con su epitafio y la compañía tiene una menos"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-tras.spec.ts]
  related: [DEC-066, DEC-080]
---

# TC-635 — Con muerte permanente, la unidad caída muere: se ve con su epitafio y la compañía tiene una menos

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-050]], [[HU-068]]
- **Datos de prueba:** batalla ya jugada con `playBattle` (primera semilla desde 20261119 con victoria y alguna baja propia) inyectada en fase «batalla» con su registro (`batallaTerminada`).
- **Pasos:** continuar; la batalla retomada termina; «Continuar»; leer «Tras la batalla».
- **Resultado esperado:** cada muerta sale con «Aquí yace …» y no gana Experiencia; la compañía tiene tantas unidades menos como muertas; el reloj avanza los tramos de la batalla; cada viva tiene su Experiencia con desglose o su motivo.
- **Evidencia:** `tests/evidence/<fecha>/TC-635/`: `NN-batalla-terminada.png`, `NN-tras-con-muerta.png`, `NN-despues-de-continuar.png`.
