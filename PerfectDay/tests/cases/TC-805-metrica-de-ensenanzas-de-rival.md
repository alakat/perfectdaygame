---
id: TC-805
type: test
title: "Enseñanzas de rival: veces ofrecida y elegida por pieza y ventaja de las sendas con alguna"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-ensenanzas.test.ts]
  related: [DEC-074]
---

# TC-805 — Enseñanzas de rival: veces ofrecida y elegida por pieza y ventaja de las sendas con alguna

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §4.9, BRIEF-S §6 (S3-04 (c)))
- **Datos de prueba:** seis sendas reales de «codicioso» con La Guardia (semillas 1 a 6); cuatro resúmenes de «cauto» construidos a mano con dos piezas ofrecidas 4 y 2 veces y elegidas 1 y 2 veces, dos sendas con alguna elegida (ganadas) y dos sin ninguna (una ganada).
- **Pasos:** `runSenda` y `resumirSenda`; `metricasEnsenanzasDeRival`; `construirInforme` de R3.
- **Resultado esperado:** las ofrecidas del resumen son las que anota runSenda y todos los ids son de `rivales.ensenables`; uso 25 % y 100 %, pieza sin ofertas con uso nulo; ganadas con alguna 100 %, sin ninguna 50 %, ventaja 50 puntos; los dos datos vigilados del informe (uso por pieza: máximo 100 %, no cumple; ventaja: 50 puntos, no cumple); sin ofertas, sin datos. No se comprueba ningún indicador de una simulación (ESP-012 §8.1).
- **Evidencia:** `tests/evidence/<fecha>/TC-805/sendas.json` y `metricas.json`.
