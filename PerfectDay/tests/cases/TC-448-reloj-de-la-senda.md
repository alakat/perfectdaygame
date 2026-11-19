---
id: TC-448
type: test
title: "Reloj de la senda: franjas, marchas, llegadas y avance por batalla"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009]
  implemented_by: [packages/senda/test/clock.test.ts]
---

# TC-448 — Reloj de la senda: franjas, marchas, llegadas y avance por batalla

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda.json real; copias con minutosPorUT 1 y 5; senda de la semilla 17 con batallas fabricadas.
- **Pasos:** consultar slotAt y lightAt en los bordes de franja; comparar arrivals() con el resultado de elegirParada; resolver una batalla de 52 UT.
- **Resultado esperado:** cada franja empieza en su minuto y el anterior es de la previa; 23:59 → 00:00; arrivals anuncia reloj, franja y luz exactos; la batalla avanza battleMinutes con cada conversión.
- **Evidencia:** `tests/evidence/<fecha>/TC-448/franjas.json`, `tests/evidence/<fecha>/TC-448/llegadas.json`, `tests/evidence/<fecha>/TC-448/batalla-minutos.json`.
