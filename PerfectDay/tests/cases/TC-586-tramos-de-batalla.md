---
id: TC-586
type: test
title: "Tramos de batalla y reliquias de tiempo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [packages/senda/test/v2-reloj.test.ts]
  related: [DEC-065]
---

# TC-586 — Tramos de batalla y reliquias de tiempo

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-049]]
- **Datos de prueba:** Configuración de prueba con utPorTramo 10, utPorTramoMin 3 y tramosMinBatalla 1; reliquias de tiempo del senda.json real.
- **Pasos:** battleStretches con 9, 10, 19, 38 y 80 UT con y sin Clepsidra; cada reliquia de tiempo; resolveBattle de una victoria.
- **Resultado esperado:** 1, 1, 1, 3 y 8 tramos; con Clepsidra 0, 0, 0, 2 y 7; Reloj del coloso baja utPorTramo con suelo; Arena espesa suma; Reloj de sol y Reloj maldito restan y suman tramos a la marcha con mínimo; Tambor la multiplica hacia arriba; resolveBattle avanza battleStretches y lo anota en batallaResuelta.tramos.
- **Evidencia:** `tests/evidence/<fecha>/TC-586/` (tramos-de-batalla.json)
