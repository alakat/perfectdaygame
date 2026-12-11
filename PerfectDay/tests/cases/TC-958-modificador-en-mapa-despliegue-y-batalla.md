---
id: TC-958
type: test
title: "Modificador de batalla visible en el detalle de la parada, en el despliegue y en la cabecera de batalla"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, a-06, a-07]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/stops.ts, packages/senda/src/types.ts, apps/client/src/ui/senda/comun.tsx, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-079, DEC-080, DEC-086]
---

# TC-958 — Modificador de batalla visible en el detalle de la parada, en el despliegue y en la cabecera de batalla

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-06 y A-07 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda cuya primera parada, convertida en batalla, tiene modificador sorteado (`arrivals(...)[0].modificador`).
- **Pasos:** elegir la parada en el mapa; marchar; mirar el despliegue; empezar la batalla.
- **Resultado esperado:** el chip con nombre y efecto del modificador sale en el detalle de la parada, en el despliegue (fuera del desplegable) y en la cabecera de la batalla; el despliegue avisa de que un empate o una batalla sin vencedor cuentan como derrota y la cabecera de batalla dice «Perder o empatar termina la senda».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-958/` y copia en `okf/arte/exp-arte/o1s-TC-958-*.png`.
