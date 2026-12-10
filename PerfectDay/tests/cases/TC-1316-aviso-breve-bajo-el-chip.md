---
id: TC-1316
type: test
title: "El aviso breve sale bajo el chip de la batalla, sin taparlo (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts, apps/client/src/ui/combate/cartucho-combate.css]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-121]
---

# TC-1316 — El aviso breve sale bajo el chip de la batalla, sin taparlo (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** batalla de La Senda con animación lenta y la IA en pausa larga.
- **Pasos:** golpear al Acechador y medir el aviso breve y el chip.
- **Resultado esperado:** el borde de arriba de los avisos queda por debajo del chip.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1316/`; copia `okf/arte/exp-arte/o5-TC-1316-*.png`.
