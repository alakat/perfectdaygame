---
id: TC-1005
type: test
title: "Las barras de vida de la compañía en la cabecera de La Senda: verdes solo con la vida completa"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-e2e, exp-ola2, senda, d-6]
relations:
  traces_to: [ESP-013, ESP-011]
  implemented_by: [tests/e2e/ola2-interfaz-combate.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda.css, apps/client/src/game/prevision.ts]
  related: [DEC-095, DEC-096, DEC-079]
---

# TC-1005 — Las barras de vida de la compañía en la cabecera de La Senda: verdes solo con la vida completa

- **Tipo:** camino feliz, alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2) y [[ESP-011]] (interfaz); adaptación a v2 de la interfaz de combate de la ola 1 (D-2, D-6, D-8).
- **Datos de prueba:** senda guardada con una unidad con la vida completa, otra a la que le falta un punto y el resto a un tercio.
- **Pasos:** continuar la senda y mirar la barra de cada unidad en la cabecera.
- **Resultado esperado:** la barra de la unidad entera es verde (`data-tono="completa"`); la de la que ha perdido un solo punto y las demás, rojas (`data-tono="herida"`). Es la misma regla que en el tablero y en la ventana de la unidad (TC-973).
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA2/TC-1005/` y copia en `okf/arte/exp-arte/o2-TC-1005-*.png`.
