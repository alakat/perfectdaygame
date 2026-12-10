---
id: TC-1313
type: test
title: "El rival que cae por su veneno antes de actuar lo dice en la cola y no lleva pastilla (E2E)"
status: vigente
tags: [test, error, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-098, DEC-122]
---

# TC-1313 — El rival que cae por su veneno antes de actuar lo dice en la cola y no lleva pastilla (E2E)

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** batalla de La Senda: el Acechador (B1) a 1 PV con veneno que actúa en la UT 35; su turno, en la UT 40.
- **Pasos:** abrir la batalla y mirar la cola y el tablero.
- **Resultado esperado:** la fila de B1 dice «cae antes de actuar» y no hay pastilla sobre él; el otro rival sí enseña su intención.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1313/`; copia `okf/arte/exp-arte/o5-TC-1313-*.png`.
