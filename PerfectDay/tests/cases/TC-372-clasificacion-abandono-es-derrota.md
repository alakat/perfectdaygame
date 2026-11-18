---
id: TC-372
type: test
title: "Abandonar una partida en línea cuenta como derrota"
status: vigente
tags: [test, error, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/server/test/ranking.test.ts]
  related: [DEC-046]
---

# TC-372 — Abandonar una partida en línea cuenta como derrota

- **Tipo:** camino alternativo
- **Nivel:** integración (servidor real en memoria)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** cuentas nuevas ana372 y bruno372, ejército del vertical slice, semilla 21.
- **Pasos:** Ana y Bruno llegan a EN_PARTIDA; Bruno sale voluntariamente de la sala; se pide `GET /ranking/me` de cada uno.
- **Resultado esperado:** la partida termina por abandono con Ana ganadora; Ana 1016 puntos y 1 victoria (+16); Bruno 984 y 1 derrota (−16).
- **Evidencia:** `tests/evidence/<fecha>/TC-372/` (`http.log`, `server.log`, `resultado.json`, trazas).
