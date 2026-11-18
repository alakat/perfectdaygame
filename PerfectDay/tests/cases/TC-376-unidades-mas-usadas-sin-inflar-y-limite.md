---
id: TC-376
type: test
title: "Repetir jugador o anotación no infla el recuento, la versión es la vigente y el límite se acota"
status: vigente
tags: [test, error, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  depends_on: [DS-006]
  implemented_by: [apps/server/test/ranking.test.ts]
  related: [DEC-047, DEC-037]
---

# TC-376 — Repetir jugador o anotación no infla el recuento, la versión es la vigente y el límite se acota

- **Tipo:** camino alternativo
- **Nivel:** integración (servidor real en memoria + HTTP)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** [[DS-006]] publicado por eva376; bruno376 lleva DOS copias de la unidad en dos partidas contra ana376 (que solo lleva originales).
- **Pasos:** Dos partidas; se repite la anotación de la primera; se intenta anotar una unidad original y una inexistente; Eva publica la versión 2; `GET /units/popular` con `limit=999`, `limit=1` y `limit=abc`.
- **Resultado esperado:** la unidad figura con 2 partidas y 1 jugador distinto, versión 2 y el nombre nuevo; la anotación repetida y las unidades originales o inexistentes no añaden filas; es la primera de la lista y `limit=1` devuelve solo esa; el límite no válido responde 200 con el valor por defecto y nunca más de 50.
- **Evidencia:** `tests/evidence/<fecha>/TC-376/` (`http.log`, `server.log`, `populares.json`).
