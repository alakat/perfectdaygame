---
id: TC-1315
type: test
title: "La cabecera de La Senda espera a que el tablero enseñe el final de la batalla (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-099, DEC-120]
---

# TC-1315 — La cabecera de La Senda espera a que el tablero enseñe el final de la batalla (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720; solo con v2: con v1 la daga tiene tirada y puede fallar, y la batalla no terminaría con ese golpe)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** batalla de La Senda con animación (anim=1): el segundo rival caído y el Acechador a 1 PV junto al Asesino.
- **Pasos:** golpear con la Daga envenenadora; mirar el reloj de la cabecera mientras anima y al verse el final.
- **Resultado esperado:** mientras el tablero anima, el reloj de la cabecera no cambia; con la pantalla de fin a la vista, ya avanzó.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1315/`; copia `okf/arte/exp-arte/o5-TC-1315-*.png`.
