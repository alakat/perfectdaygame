---
id: TC-465
type: test
title: "Cabecera con el reloj de franjas y tramos tras marchar, tras combatir y de noche"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-465 — Cabecera con el reloj de franjas y tramos tras marchar, tras combatir y de noche

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda recién creada; guardado de victoria segura; senda en el mapa al empezar la franja «noche» (primer tramo de la franja según `reloj.tramosPorFranja`). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** continuar; marchar; jugar la victoria segura; continuar la senda nocturna.
- **Resultado esperado:** en cada paso, día, franja y tramo de la cabecera («Día N · Franja · tramo K») son los de clockParts(config, run.reloj) del guardado, y el reloj de tramos marca la franja actual, los tramos gastados, el actual y los que quedan; plazo y tramos sin acampar son deadline − reloj y awakeStretches; de noche la franja «noche» es la actual, las otras tres están pasadas y el fondo del mapa sigue la franja. La parte del arco de 24 horas (luna) de v1 queda sin objeto en v2.
- **Evidencia:** `tests/evidence/<fecha>/TC-465/`: `01-cabecera-al-empezar.png`, `02-cabecera-tras-la-marcha.png`, `03-cabecera-tras-la-batalla.png`, `04-cabecera-de-noche.png`.
- **Cambio (DEC-137):** la cabecera ya no enseña plazo ni vela de la vigilia; se quitaron sus comprobaciones al empezar.
