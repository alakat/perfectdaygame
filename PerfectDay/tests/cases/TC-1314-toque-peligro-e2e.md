---
id: TC-1314
type: test
title: "En táctil, un toque enseña el detalle de la zona de peligro y otro lo cierra (E2E)"
status: vigente
tags: [test, happy-path, error, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-100, DEC-120]
---

# TC-1314 — En táctil, un toque enseña el detalle de la zona de peligro y otro lo cierra (E2E)

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, táctil, 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** batalla de La Senda con el Asesino junto al Acechador; casillas vacías alrededor del Acechador.
- **Pasos:** tocar una casilla con la zona apagada; encender «Peligro»; tocar casillas hasta una amenazada; tocarla otra vez.
- **Resultado esperado:** apagada, nada; encendida, la tarjeta con quién amenaza esa casilla; el segundo toque la cierra.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1314/`; copia `okf/arte/exp-arte/o5-TC-1314-*.png`.
