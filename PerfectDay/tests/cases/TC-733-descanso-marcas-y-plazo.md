---
id: TC-733
type: test
title: "Descanso al raso: una marca por tramo y hasta qué momento"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mercado.spec.ts]
  related: [DEC-065, DEC-079, DEC-137]
---

# TC-733 — Descanso al raso: una marca por tramo y hasta qué momento

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]], [[HU-069]]
- **Datos de prueba:** `nueva()` en el mapa; `restOptions` y `deadline` calculados en el test.
- **Pasos:** pulsar «Descansar»; pasar por cada descanso; elegir uno sin riesgo.
- **Resultado esperado:** cada tarjeta tiene una marca por tramo y dice «Quedarían N tramos de plazo» con N = plazo − `hasta`; al pasar, la cabecera marca `hasta`; ninguna vence el plazo; tras descansar, el reloj es `hasta`.
- **Evidencia:** `tests/evidence/<fecha>/TC-733/`: `NN-descansos-con-marcas.png`, `NN-tras-acampar.png`.
- **Cambio (DEC-137):** se retiraron los tramos de plazo que quedarían y `data-vence`.
