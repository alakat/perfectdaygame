---
id: TC-592
type: test
title: "Muerte permanente: quien cae muere y la plaza se conserva"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [packages/senda/test/v2-muerte.test.ts]
  related: [DEC-080]
---

# TC-592 — Muerte permanente: quien cae muere y la plaza se conserva

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-053]]
- **Datos de prueba:** Senda lineal con muerte permanente (modo por defecto).
- **Pasos:** Resolver una victoria con una caída.
- **Resultado esperado:** La caída sale de compania y está en muertas con 0 PV y sin sumar historial.caidas; hay unidadMuerta con causa muertePermanente y no hay unidadCaida ni cicatrizRecibida; plazas no cambia; la muerta no cobra experiencia.
- **Evidencia:** `tests/evidence/<fecha>/TC-592/` (muerte.json)
