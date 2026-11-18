---
id: TC-371
type: test
title: "Una partida contra la IA no puntúa ni aparece en la clasificación"
status: vigente
tags: [test, error, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/server/test/ranking.test.ts]
  related: [DEC-046]
---

# TC-371 — Una partida contra la IA no puntúa ni aparece en la clasificación

- **Tipo:** camino alternativo
- **Nivel:** integración (servidor real en memoria)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** cuenta nueva ana371, ejército de cuatro unidades originales, semilla 3.
- **Pasos:** Ana crea una partida contra la IA y la juega hasta el final; se piden `GET /ranking/me` y `GET /ranking?limit=50`.
- **Resultado esperado:** la partida termina; Ana sigue con 1000 puntos, 0 partidas, sin posición ni última partida puntuada; ni Ana ni «IA» aparecen en la clasificación y no hay filas nuevas en `rated_matches`.
- **Evidencia:** `tests/evidence/<fecha>/TC-371/` (`http.log`, `server.log`, `resultado.json`, traza de Ana).
