---
id: TC-953
type: test
title: "Cambio de día: «Nuevo día, los enemigos son más poderosos»"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, a-03, p-03]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/game/senda/parte.ts, apps/client/src/ui/senda/Parte.tsx]
  related: [DEC-072, DEC-065, DEC-079]
---

# TC-953 — Cambio de día: «Nuevo día, los enemigos son más poderosos»

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-03 y P-03 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda en el último tramo de la noche del día 1 (reloj 4·T − 1), sin malos encuentros y con la primera parada convertida en campamento.
- **Pasos:** marchar a la parada; leer el parte; pulsar «Entendido».
- **Resultado esperado:** parte en modo leer con el texto exacto «Nuevo día, los enemigos son más poderosos», el resumen del día 1, el reloj antes → después y el cambio de franja de noche a alba; la cabecera pasa al día 2; se cierra con «Entendido».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-953/` y copia en `okf/arte/exp-arte/o1s-TC-953-*.png`.
