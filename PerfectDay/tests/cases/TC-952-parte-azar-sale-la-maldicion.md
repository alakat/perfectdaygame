---
id: TC-952
type: test
title: "Opción con azar: si sale la maldición, el parte lo dice en tono negativo y Escape lo cierra"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, a-03]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/effects.ts, apps/client/src/game/senda/parte.ts]
  related: [DEC-079, DEC-061]
---

# TC-952 — Opción con azar: si sale la maldición, el parte lo dice en tono negativo y Escape lo cierra

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-03 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda ante «El cofre sellado» con una semilla en la que abrirlo da la rama del 30 % (maldición).
- **Pasos:** pulsar «Abrir»; leer el parte; pulsar Escape.
- **Resultado esperado:** «La suerte decidió: salió «una maldición al azar» (tenía un 30 % de probabilidad).» y «Maldición recibida: <nombre>» con tono malo; modo leer; Escape lo cierra.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-952/` y copia en `okf/arte/exp-arte/o1s-TC-952-*.png`.
