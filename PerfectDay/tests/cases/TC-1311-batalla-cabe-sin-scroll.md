---
id: TC-1311
type: test
title: "La batalla de La Senda cabe sin scroll en el menú ni en la cola (E2E)"
status: vigente
tags: [test, happy-path, error, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts, apps/client/src/ui/combate/ola5-combate.css, apps/client/src/ui/senda/Batalla.tsx, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/MatchScreen.tsx]
  depends_on: [tests/e2e/combate-fixtures.ts, tests/e2e/senda-fixtures.ts]
  related: [DEC-084, DEC-103, DEC-121]
---

# TC-1311 — La batalla de La Senda cabe sin scroll en el menú ni en la cola (E2E)

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, 1280×720, 960×640 y 1440×900)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** (a) el Asesino activo (menú de seis acciones con dos dagas sin objetivo); (b) compañía llena con sus tres plazas desplegadas (seis o siete turnos en la cola, con v1 y con v2); (c) 1440×900.
- **Pasos:** abrir la batalla y medir el menú, la cola, la página, el chip y la ventana de la unidad.
- **Resultado esperado:** menú y cola sin scroll, la página no se desplaza, sin la franja del logotipo, chip de una fila (≤ 48 px), ventana de la unidad con su cabecera (≥ 100 px) dentro de la pantalla; la compañía de la cabecera, con su sprite; por debajo de 700 px de alto las filas de la cola van algo más juntas; a 1440×900 la cabecera de la senda sigue en una fila.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1311/`; copia `okf/arte/exp-arte/o5-TC-1311-*.png`.
