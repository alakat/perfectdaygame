---
id: TC-957
type: test
title: "Tras la batalla de noche en modo clásico: botín nocturno en el desglose y caída a la vista"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, a-04]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/battle.ts, apps/client/src/game/senda/tras.ts, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-071, DEC-080, DEC-079]
---

# TC-957 — Tras la batalla de noche en modo clásico: botín nocturno en el desglose y caída a la vista

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-04 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla ganada de noche, en modo clásico, con al menos una unidad caída (`batallaTerminada` con `deNoche(enModo(true))`).
- **Pasos:** continuar; pasar a «Tras la batalla».
- **Resultado esperado:** el desglose incluye «botín nocturno +K» (K > 0, el del evento) y la línea «… cayó y vuelve con N PV» se ve sin desplegar nada, en tono malo.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-957/` y copia en `okf/arte/exp-arte/o1s-TC-957-*.png`.
