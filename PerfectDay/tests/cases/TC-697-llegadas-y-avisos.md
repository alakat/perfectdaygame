---
id: TC-697
type: test
title: "Llegadas: rival de la parada y los cuatro avisos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-llegadas.test.ts]
  related: [DEC-068]
---

# TC-697 — Llegadas: rival de la parada y los cuatro avisos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real; semillas 1 a 1 000, cada una con todas sus paradas como origen y un tercio llegando tarde (día 9 o más).
- **Pasos:** arrivals de cada estado; stopRival para conocer el modificador; deploySlots.
- **Resultado esperado:** las paradas que no son de combate traen rival null; las de combate, plantilla y asaltos; avisos contiene sentencia, fueraDeZona, refuerzos y superioridad exactamente cuando se cumple su condición, sin repetir y en ese orden; los cuatro salen alguna vez.
- **Evidencia:** `tests/evidence/<fecha>/TC-697/` (avisos.json)
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
