---
id: TC-752
type: test
title: "«nocturno»: ruta y descansos para luchar de noche o en el crepúsculo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r2-politicas.test.ts]
  related: [DEC-071]
---

# TC-752 — «nocturno»: ruta y descansos para luchar de noche o en el crepúsculo

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §5.6, BRIEF-S §3 y §5 (S2-01))
- **Datos de prueba:** La Guardia (semilla 3) en el mapa con dos paradas elegibles convertidas en batallas: a dos tramos del ocaso con marchas de 1 y 4 tramos (llegada de día y en el crepúsculo), y a mediodía con marchas de 1 y 2 tramos (las dos de día); el resto de paradas, encrucijadas. Las luces se leen de `arrivals`.
- **Pasos:** pedir la acción a «nocturno» y a «cauto».
- **Resultado esperado:** con una llegada de día y otra en el crepúsculo, «nocturno» elige el crepúsculo y «cauto» (compañía diurna) el día; si todas las llegadas son de día, «nocturno» descansa (acampada hasta el ocaso o alto) y «cauto» marcha.
- **Evidencia:** `tests/evidence/<fecha>/TC-752/nocturno.json`.
