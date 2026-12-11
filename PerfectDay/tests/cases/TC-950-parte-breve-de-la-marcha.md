---
id: TC-950
type: test
title: "Parte breve tras una marcha: reloj antes → después, anclado bajo la cabecera y que se cierra solo"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, a-03]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/game/senda/parte.ts, apps/client/src/ui/senda/Parte.tsx, apps/client/src/ui/senda/SendaScreen.tsx]
  related: [DEC-065, DEC-079, DEC-086]
---

# TC-950 — Parte breve tras una marcha: reloj antes → después, anclado bajo la cabecera y que se cierra solo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-03 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda «guardia» con semilla 20261119 y la primera parada convertida en campamento (marcha de día, sin riesgo).
- **Pasos:** continuar la senda, elegir la parada y pulsar «Marchar»; mirar el parte; esperar.
- **Resultado esperado:** sale el parte «Marcha» en modo breve (role status) justo debajo de la cabecera y dentro de 1280×720, con «Reloj: Día 1 · Alba → Día 1 · Alba (+N tramos)» (N de `arrivals`); no tiene botón, no recibe el ratón (pointer-events none) y el campamento de debajo se ve; se cierra solo antes de 15 s.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-950/` y copia en `okf/arte/exp-arte/o1s-TC-950-*.png`.
