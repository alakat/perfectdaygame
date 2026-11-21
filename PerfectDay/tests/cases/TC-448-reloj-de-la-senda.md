---
id: TC-448
type: test
title: "Reloj de la senda: franjas, marchas, llegadas y avance por batalla"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/clock.test.ts]
---

# TC-448 — Reloj de la senda: franjas, marchas, llegadas y avance por batalla

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda.json real (solo invariantes); copias con 10 y 3 tramos por franja; copias con utPorTramo 5 y 10 (utPorTramoMin 3, tramosMinBatalla 1 y 3) y reliquias de prueba con utPorTramo −4 y tramosBatalla (gratis y extra); senda de la semilla 17 con batallas fabricadas.
- **Pasos:** consultar slotAt, lightAt, clockParts y nextSlotStart en los bordes de franja y de día; comparar arrivals() con el resultado de elegirParada; ganar una parada de 52 UT por asalto y calcular battleStretches y utPerStretch con y sin reliquias.
- **Resultado esperado:** cada franja empieza en el tramo i × tramosPorFranja del día (tramo 1) y el tramo anterior es el último de la previa; el último tramo de la noche del día 1 (4T − 1) pasa al alba del día 2 (4T); nextSlotStart da el primer reloj posterior en que empieza la franja; arrivals anuncia tramos, reloj, franja y luz exactos; una parada de k × utPorTramo UT gasta k tramos (floor), con mínimo tramosMinBatalla, utPorTramo de las reliquias con suelo utPorTramoMin y tramosBatalla restando las gratis y sumando las extra, nunca por debajo de 0.
- **Evidencia:** `tests/evidence/<fecha>/TC-448/franjas.json`, `tests/evidence/<fecha>/TC-448/llegadas.json`, `tests/evidence/<fecha>/TC-448/batalla-tramos.json`.
