---
id: TC-435
type: test
title: "«Jugada de la IA» e «IA juega por mí» envían directo"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-053]
---

# TC-435 — «Jugada de la IA» e «IA juega por mí» envían directo

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `ia=20`, `anim=0`.
- **Pasos:** pulsar «Jugada de la IA» seis veces; activar «IA juega por mí» hasta más de cinco intenciones; desactivarlo.
- **Resultado esperado:** cada jugada se confirma al instante, nunca hay borrador y al final las intenciones enviadas y confirmadas coinciden.
- **Evidencia:** `tests/evidence/<fecha>/TC-435/` (capturas).
