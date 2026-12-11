---
id: TC-1304
type: test
title: "La pastilla y la cola de turnos usan la vida que habrá al actuar el rival (unitario, cliente v2)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test-v2/ola5-intencion.test.ts, apps/client/src/game/intenciones.ts, apps/client/src/game/timeline.ts]
  related: [DEC-079, DEC-098, DEC-122]
---

# TC-1304 — La pastilla y la cola de turnos usan la vida que habrá al actuar el rival (unitario, cliente v2)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest, v2)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** duelo en el mapa de práctica: el objetivo con la vida justa para no caer de un golpe salvo tras su veneno; el rival a 1 PV con veneno.
- **Pasos:** `intencionesVista`, `marcasDeRivales` y `textoIntencionFila`.
- **Resultado esperado:** sin veneno no hay calavera; con veneno la cifra se recorta a la vida tras el veneno y la calavera es «seguro»; el rival que cae antes dice «caerá antes de actuar» / «cae antes de actuar» y no lleva pastilla.
- **Evidencia:** `tests/evidence/<fecha>/TC-1304/*.json`.
