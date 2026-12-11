---
id: TC-973
type: test
title: "La barra de vida es verde solo con la vida completa y roja en cuanto falta algo"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, combate, d-6]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/board/Board.ts, apps/client/src/ui/combate/PanelUnidad.tsx, apps/client/src/ui/combate/ola1-combate.css]
  related: [DEC-086, DEC-077]
---

# TC-973 — La barra de vida es verde solo con la vida completa y roja en cuanto falta algo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora D-6 de la ola 1 (petición expresa de Miki).
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: un rival con 40 de 200 PV, otro con 299 de 300 y el resto con la vida completa.
- **Pasos:** leer las barras del tablero; señalar un rival entero y uno herido; golpear al entero.
- **Resultado esperado:** en el tablero, toda unidad con la vida completa lleva la barra verde y toda unidad a la que le falta algo (aunque sea 1 PV) la lleva roja; en la ventana de la unidad, igual, con la cifra «40/200» y la barra al 20 % de su largo (no depende solo del color); tras el golpe, la barra del rival pasa a roja.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-973/` y copia en `okf/arte/exp-arte/o1c-TC-973-*.png`.
