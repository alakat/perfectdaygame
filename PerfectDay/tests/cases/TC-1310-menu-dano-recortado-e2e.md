---
id: TC-1310
type: test
title: "El daño del menú contra el objetivo señalado no pasa de su vida (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-104, DEC-120]
---

# TC-1310 — El daño del menú contra el objetivo señalado no pasa de su vida (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** batalla de La Senda (`escenario()`) con el Asesino en (3,3) y el Acechador (B1) con 6 PV en (4,3).
- **Pasos:** señalar al Acechador; elegir la Daga envenenadora y señalarlo otra vez.
- **Resultado esperado:** el menú dice «6 vs Acechador» (tooltip «6 PV (de N»); el bocadillo, 6.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1310/`; copia `okf/arte/exp-arte/o5-TC-1310-*.png`.
