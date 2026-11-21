---
id: TC-732
type: test
title: "Campamento: descansos con sus marcas, entrenar, plaza y recluta"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mercado.spec.ts]
  related: [DEC-069, DEC-079]
---

# TC-732 — Campamento: descansos con sus marcas, entrenar, plaza y recluta

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-069]]
- **Datos de prueba:** `enParada("campamento")` con 500 provisiones (muerte permanente).
- **Pasos:** abrir el campamento; comprar la plaza con su confirmación; elegir un descanso disponible.
- **Resultado esperado:** cada descanso tiene una marca por tramo (`coste.tramos`); se ven entrenar, la plaza con su precio y el recluta; la plaza comprada sube `plazas` en uno y el descanso saca de la fase de campamento.
- **Evidencia:** `tests/evidence/<fecha>/TC-732/`: `NN-campamento.png`, `NN-plaza-y-descanso.png`.
