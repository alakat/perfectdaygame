---
id: TC-976
type: test
title: "Ataque preparado que impacta: animación propia y línea en el registro"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, combate, p-11]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/board/Board.ts, apps/client/src/game/rotulos.ts]
  related: [DEC-042, DEC-086]
---

# TC-976 — Ataque preparado que impacta: animación propia y línea en el registro

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720, animaciones al doble de duración)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora P-11 de la ola 1 de feedback al jugador.
- **Datos de prueba:** la misma escena de TC-975.
- **Pasos:** confirmar el hacha; esperar al turno del Mago; terminar su activación.
- **Resultado esperado:** al encolar sale el rótulo «Carga Hacha… / impacta en la UT 9» y la unidad queda cargando; al llegar la UT 9 sale el rótulo «¡Hacha impacta!» sobre el objetivo (embestida larga, onda y sacudida, distinta de un golpe normal); no sale ningún rótulo de fallo; al acabar no queda nadie cargando y el registro tiene «prepara Hacha contra Acechador» y «descarga su ataque preparado sobre Acechador con Hacha: N PV de daño».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-976/` y copia en `okf/arte/exp-arte/o1c-TC-976-*.png`.
