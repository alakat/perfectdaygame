---
id: TC-1014
type: test
title: "Intención enemiga en la línea de tiempo y sobre el rival que actuará; cambia al alejarse"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola3, intencion-enemiga, d-5]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola3-feedback-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/game/intenciones.ts, apps/client/src/ui/combate/ola3-combate.css]
  related: [DEC-045, DEC-079, DEC-095]
---

# TC-1014 — Intención enemiga en la línea de tiempo y sobre el rival que actuará; cambia al alejarse

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** batalla de La Senda retomada (`escenario()`, compañía «El Círculo»): Asesino activo (UT 1) aislado en (9,6); Acechador (B1, UT 2) y Hostigador (B2, UT 3) a su alcance tras moverse; Mago y Goliath lejos. Cifras esperadas de `planIntents` con el perfil del rival.
- **Pasos:** abrir la batalla; mirar las fichas de B1 y B2 y las pastillas sobre B1 y B2; señalar la ficha de B1; mover al Asesino a la casilla que menos golpes recibe (con v2, ninguno).
- **Resultado esperado:** cada ficha rival lleva el retrato del Asesino y la cifra prevista (una con v2; banda con v1); sobre B1 y B2 (no sobre el Asesino, que no lleva marca) una pastilla «→ Asesino −N» con la cifra del núcleo recortada a la vida que le quede en ese momento (calavera si ese golpe lo derriba; «(cae antes)» sin cifra si un rival anterior ya lo derriba), y la frase completa en su `title` sin tapar botones; el tooltip de la ficha dice «<B1> (en N UT) se acercará y golpeará a …»; tras moverse, las fichas y las pastillas son las de las intenciones recalculadas (con v2, ninguna sobre el Asesino).
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA3/TC-1014/` y copia en `okf/arte/exp-arte/o3-TC-1014-*.png`.
