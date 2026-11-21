---
id: TC-629
type: test
title: "Cada camino y cada parada enseñan sus tramos y su llegada, y la luz anunciada es la de la batalla"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mapa.spec.ts]
  related: [DEC-065, DEC-079]
---

# TC-629 — Cada camino y cada parada enseñan sus tramos y su llegada, y la luz anunciada es la de la batalla

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]], [[HU-069]]
- **Datos de prueba:** `enTramo("dia", 2)` con la primera parada elegible convertida en batalla; llegadas de `arrivals()` y descansos de `restOptions()`.
- **Pasos:** leer el detalle de la parada; pasar por ella; abrir «Descansar» y pasar por un descanso; volver y marchar.
- **Resultado esperado:** el detalle dice «Marcha de N tramos» y el día y la franja de llegada (`formatFranja`); al pasar por la parada o por el descanso el reloj de la cabecera marca la llegada (el tramo si cae en la franja actual; si no, la franja y «Acabarías en …»); cada descanso dice «Dura N tramos: hasta el …»; tras marchar, la batalla empieza con la luz y el reloj anunciados.
- **Evidencia:** `tests/evidence/<fecha>/TC-629/`: `NN-llegada-en-la-cabecera.png`, `NN-descanso-en-la-cabecera.png`, `NN-batalla-con-la-luz-anunciada.png`.
