---
id: TC-373
type: test
title: "Cerrar dos veces la misma partida no puntúa dos veces; el empate reparte según Elo"
status: vigente
tags: [test, error, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/server/test/ranking.test.ts]
  related: [DEC-046]
---

# TC-373 — Cerrar dos veces la misma partida no puntúa dos veces; el empate reparte según Elo

- **Tipo:** camino de error
- **Nivel:** integración (servidor real en memoria + servicio de clasificación)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** cuentas nuevas ana373 y bruno373; una partida terminada por abandono (semilla 22).
- **Pasos:** Tras puntuarse la partida, se vuelve a pedir al servicio que la puntúe (con el mismo resultado y con el contrario); se intenta puntuar una partida de una cuenta contra sí misma; se puntúa un empate entre Ana (1016) y Bruno (984).
- **Resultado esperado:** los dos segundos cierres devuelven null y nada cambia (mismas puntuaciones, mismo número de filas en `rated_matches`); la partida contra uno mismo no puntúa; el empate deja a Ana en 1015 (−1) y a Bruno en 985 (+1), con un empate anotado a cada uno.
- **Evidencia:** `tests/evidence/<fecha>/TC-373/` (`http.log`, `server.log`, `resultado.json`).
