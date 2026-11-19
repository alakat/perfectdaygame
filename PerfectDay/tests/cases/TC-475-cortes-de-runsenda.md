---
id: TC-475
type: test
title: "Cortes de runSenda"
status: vigente
tags: [test, error-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-runsenda.test.ts]
  related: [DEC-055]
---

# TC-475 — Cortes de runSenda

- **Tipo:** camino de error
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** senda.json real; semilla 3 con El Círculo y maxEvents 10; políticas de prueba que devuelven una parada que no existe, una acción de otra fase o que solo descansan; una compañía que no existe.
- **Pasos:** ejecutar runSenda con cada caso.
- **Resultado esperado:** la batalla queda atascada (atascada: true, motivo atascada) y la senda termina en derrota; la acción ilegal corta con PARADA_NO_CONECTADA o FASE_INCORRECTA y la compañía desconocida con COMPANIA_DESCONOCIDA y run null, sin lanzar; la política que solo descansa hace como mucho un descanso por tramo y la senda termina.
- **Evidencia:** `tests/evidence/<fecha>/TC-475/atascada.json`, `tests/evidence/<fecha>/TC-475/ilegal.json`, `tests/evidence/<fecha>/TC-475/solo-descansa.json`.
