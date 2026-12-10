---
id: TC-1317
type: test
title: "La cámara deja la activa y su objetivo fuera de las ventanas fijas (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts, apps/client/src/ui/BoardView.tsx, apps/client/src/ui/combate/camara.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-086, DEC-121]
---

# TC-1317 — La cámara deja la activa y su objetivo fuera de las ventanas fijas (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** práctica (semilla 11) durante cuatro turnos y batalla de La Senda con el Asesino junto al Acechador.
- **Pasos:** en cada turno, el punto de la activa; en La Senda, también el de su objetivo.
- **Resultado esperado:** lo primero bajo cada punto es el lienzo del tablero (ni el menú ni el chip) y la activa queda a la derecha de la columna del menú. TC-170, TC-171 y TC-672 (los que rompía la zona útil) siguen en verde.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1317/`; copia `okf/arte/exp-arte/o5-TC-1317-*.png`.
