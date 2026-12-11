---
id: TC-1024
type: test
title: "Cola de turnos: modelo, sombra de la acción y textos de cada fila (unitario)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola31, pendientes, p-14]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola31-cola.test.ts, apps/client/src/game/timeline.ts, apps/client/src/ui/combate/Timeline.tsx]
  related: [DEC-048, DEC-079, DEC-098]
---

# TC-1024 — Cola de turnos: modelo y textos

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-14 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** partida hot-seat con semilla 7 (`?modo=hotseat&semilla=7`); intenciones y sombras fabricadas.
- **Pasos:** `modeloCola` + `filasCola` con y sin sombra; `textoCuando`; `textoIntencionFila`; marcado del componente.
- **Resultado esperado:** una fila por suceso de la pila en orden 1..n, la activa primero, «más tarde» solo lo de más de +30 UT; la sombra va antes del primer suceso que quedaría detrás de ella y nunca antes de la activa; «AHORA» / «ahora» / «en N UT»; la intención con el texto de la pastilla del tablero o en dos palabras; el marcado lleva PV en barra y «Tu acción te pondrá aquí · puesto P de D».
- **Evidencia:** `tests/evidence/<fecha>/TC-1024/filas.json`, `cola.html` (reporter de unitarios).
