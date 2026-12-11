---
id: TC-1004
type: test
title: "Crítico por apoyo en pantalla: marca en el tablero, causa en el bocadillo y número flotante"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola2, reglas-v2, combate, d-2, d-8]
relations:
  traces_to: [ESP-013, ESP-011]
  implemented_by: [tests/e2e/ola2-interfaz-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/ForecastPanel.tsx, apps/client/src/game/prevision.ts, apps/client/src/game/feedback.ts]
  related: [DEC-095, DEC-096, DEC-079]
---

# TC-1004 — Crítico por apoyo en pantalla: marca en el tablero, causa en el bocadillo y número flotante

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2) y [[ESP-011]] (interfaz); adaptación a v2 de la interfaz de combate de la ola 1 (D-2, D-6, D-8).
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»): el Asesino activo con el Mago al lado (su apoyo ofensivo le cubre) y un Acechador al alcance. Solo con el conjunto v2 (con v1 se omite).
- **Pasos:** elegir «Daga envenenadora»; señalar al Acechador; confirmar el golpe con animaciones; desplegar el registro.
- **Resultado esperado:** al elegir el arma, el Acechador lleva la marca «crít.» con su causa en el `title`; el bocadillo dice «Crítico: te apoya Mago» al principio de su frase, «Quita N PV», sin fila de acierto ni bandas, y la barra tiene un solo tramo; al golpear, el número flotante es el de crítico con «crítico · con apoyo» y el registro dice «¡crítico!» y «golpe con apoyo».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA2/TC-1004/` y copia en `okf/arte/exp-arte/o2-TC-1004-*.png`.
