---
id: TC-370
type: test
title: "Una partida en línea entre dos personas puntúa la clasificación: +16 al ganador y −16 al perdedor"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/server/test/ranking.test.ts, packages/protocol/src/ranking.test.ts]
  related: [DEC-046, DEC-003]
---

# TC-370 — Una partida en línea entre dos personas puntúa la clasificación: +16 al ganador y −16 al perdedor

- **Tipo:** camino feliz
- **Nivel:** integración (servidor real en memoria + clientes de protocolo y HTTP) y unitario (fórmula)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** dos cuentas nuevas del proveedor de identidad falso (ana370, bruno370), ejército del vertical slice, semilla 5. Sin data set en fichero.
- **Pasos:** Fórmula: `eloDelta` entre iguales, contra favorito y en empate. Servidor: Ana y Bruno juegan una partida privada hasta el final; se piden `GET /ranking/me` de cada uno, `GET /ranking` sin cookie y `GET /me` del ganador.
- **Resultado esperado:** fórmula de suma cero (16/−16 entre iguales, 29/−29 al ganar a quien tiene 400 puntos más, 13/−13 en ese empate). El ganador queda con 1016 puntos y 1 victoria; el perdedor con 984 y 1 derrota; ambos con su última partida puntuada (variación +16 y −16). La clasificación pública los lista con posición, alias, puntuación, victorias y derrotas, el ganador por delante. `/me` incluye `rating: 1016` sin perder los demás campos.
- **Evidencia:** `tests/evidence/<fecha>/TC-370/` (`http.log`, `server.log`, `clasificacion.json`, trazas de los jugadores).
