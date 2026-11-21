---
id: TC-474
type: test
title: "Jugadores automáticos y runSenda"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-runsenda.test.ts]
  related: [DEC-055]
---

# TC-474 — Jugadores automáticos y runSenda

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** senda.json real; semilla 7 con La Guardia para el determinismo; semillas 1 a 50 con las compañías alternadas, por política y por modo (muerte permanente y clásico).
- **Pasos:** ejecutar runSenda dos veces con la misma entrada y comparar stableHash; jugar 50 sendas por política («aleatorio», «cauto» y «codicioso») en cada modo.
- **Resultado esperado:** mismo stableHash en las dos ejecuciones de cada política; todas las sendas terminan en victoria o derrota con error null y ninguna acción es abandonar.
- **Evidencia:** `tests/evidence/<fecha>/TC-474/determinismo.json`, `tests/evidence/<fecha>/TC-474/sendas.json`.
