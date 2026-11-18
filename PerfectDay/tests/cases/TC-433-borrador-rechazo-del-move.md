---
id: TC-433
type: test
title: "Si el servidor rechaza el Move, el borrador se deshace"
status: vigente
tags: [test, error, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-053]
---

# TC-433 — Si el servidor rechaza el Move, el borrador se deshace

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `ia=40`, `anim=0`, `rechazar=Move` (la conexión local rechaza el próximo Move como el servidor).
- **Pasos:** mover en borrador; pulsar «Esperar».
- **Resultado esperado:** aparece `aviso-rechazo` con motivo RECHAZO_DE_PRUEBA; la unidad vuelve al origen; sigue siendo su activación; solo se confirmó el Move (Esperar no se envía).
- **Evidencia:** `tests/evidence/<fecha>/TC-433/` (capturas).
