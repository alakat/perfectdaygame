---
id: TC-375
type: test
title: "Las unidades publicadas llevadas a una partida en línea cuentan; las originales no"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  depends_on: [DS-006]
  implemented_by: [apps/server/test/ranking.test.ts]
  related: [DEC-047, DEC-037]
---

# TC-375 — Las unidades publicadas llevadas a una partida en línea cuentan; las originales no

- **Tipo:** camino feliz
- **Nivel:** integración (servidor real en memoria + HTTP)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** [[DS-006]] (`tests/data/f4/unit-bundle-valido.json`) publicado por eva375 como «Ballestero 375»; ana375 y bruno375 llevan esa unidad y un arquero original.
- **Pasos:** `GET /units/popular` antes de jugar; Ana y Bruno empiezan una partida con esos ejércitos; `GET /units/popular` sin cookie.
- **Resultado esperado:** antes, lista vacía; después, una sola entrada: la unidad de Eva con su nombre, autor eva375, versión 1, 1 partida y 2 jugadores distintos. En `unit_uses` hay dos filas de esa partida y ninguna de `unit.archer`.
- **Evidencia:** `tests/evidence/<fecha>/TC-375/` (`http.log`, `server.log`, `populares.json`).
