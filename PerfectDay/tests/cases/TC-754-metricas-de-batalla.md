---
id: TC-754
type: test
title: "Métricas de batalla: unidades y coste por bando, golpes por baja y primera baja"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-052, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-metricas.test.ts]
  related: [DEC-074]
---

# TC-754 — Métricas de batalla: unidades y coste por bando, golpes por baja y primera baja

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-052]] (carril S, ESP-010 §8.3, BRIEF-S §5 (S2-02))
- **Datos de prueba:** Eventos de dominio fabricados (ataques con y sin daño, un contraataque, un hechizo de daño, un tick de estado y bajas) con A1 a A3 como unidades de la compañía; La Guardia (semilla 5) en la batalla de la primera etapa con dos unidades desplegadas; una senda de «cauto» (semilla 5) jugada con runSenda.
- **Pasos:** calcular `metricasDeCombate` sobre los eventos; `costesDeAsalto` en la batalla y fuera de ella; recorrer las batallas de la senda jugada.
- **Resultado esperado:** 3 bajas con 3 golpes con daño entre las tres (el golpe sin daño y el tick no cuentan), 1 baja de un solo golpe y la primera baja del bando rival; con la primera baja propia, «A»; sin bajas, null; las unidades y el coste de cada bando coinciden con `unitCost` sobre `rivalCatalog` (ceros fuera de la batalla); cada parada de combate de runSenda trae una métrica por asalto con unidades en los dos bandos.
- **Evidencia:** `tests/evidence/<fecha>/TC-754/metricas-de-combate.json` y `costes-y-senda.json`.
