---
id: TC-465
type: test
title: "Cabecera con el reloj de la senda tras marchar, tras combatir y de noche"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054]
---

# TC-465 — Cabecera con el reloj de la senda tras marchar, tras combatir y de noche

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda recién creada; guardado de victoria segura; senda en el mapa al empezar la franja «noche» (hora tomada de config.reloj.franjas). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** continuar; marchar; jugar la victoria segura; continuar la senda nocturna.
- **Resultado esperado:** en cada paso, día, hora y minuto de la cabecera son los de clockParts(run.reloj) del guardado; plazo y horas sin acampar son deadline − reloj y awakeMinutes; de noche el arco muestra la luna y la franja «noche», también en el fondo del mapa.
- **Evidencia:** `tests/evidence/<fecha>/TC-465/`: `01-cabecera-al-empezar.png`, `02-cabecera-tras-la-marcha.png`, `03-cabecera-tras-la-batalla.png`, `04-cabecera-de-noche-con-luna.png`.
