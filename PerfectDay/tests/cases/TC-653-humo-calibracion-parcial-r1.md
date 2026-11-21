---
id: TC-653
type: test
title: "Humo de la configuración de la calibración parcial de R1"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-humo.test.ts]
  related: [DEC-074]
---

# TC-653 — Humo de la configuración de la calibración parcial de R1

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-012 §9 pasos 1 y 1b, BRIEF-S §4, S1-04)
- **Datos de prueba:** senda.json real con la configuración final de la calibración parcial; semillas 1 a 20 con las compañías iniciales alternadas, por política («aleatorio», «cauto» y «codicioso») y por modo.
- **Pasos:** jugar las 120 sendas con runSenda.
- **Resultado esperado:** todas terminan en victoria o derrota con error null, en su modo y sin abandonar; el reloj avanza; menos de un 1 % de batallas atascadas. La evidencia guarda la experiencia, el reloj y el resumen por política y modo (no se comprueba ningún indicador).
- **Evidencia:** `tests/evidence/<fecha>/TC-653/humo.json`.
