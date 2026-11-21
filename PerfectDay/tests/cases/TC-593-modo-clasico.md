---
id: TC-593
type: test
title: "Modo clásico: las caídas vuelven"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [packages/senda/test/v2-muerte.test.ts]
  related: [DEC-056, DEC-080]
---

# TC-593 — Modo clásico: las caídas vuelven

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-053]]
- **Datos de prueba:** Senda lineal sin muerte permanente.
- **Pasos:** Resolver una victoria con una caída; entrar en un campamento.
- **Resultado esperado:** La caída vuelve con pvRetorno, suma historial.caidas, hay unidadCaida y cobra experiencia si participó; no hay muertes; el campamento no ofrece recluta.
- **Evidencia:** `tests/evidence/<fecha>/TC-593/` (modo-clasico.json)
