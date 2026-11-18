---
id: TC-359
type: test
title: "Sin localStorage ni AudioContext la partida y el botón de sonido funcionan"
status: vigente
tags: [test, error-path, nivel-e2e, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola1-tablero.spec.ts]
  related: [DEC-042]
---

# TC-359 — Sin localStorage ni AudioContext la partida y el botón de sonido funcionan

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`; `Storage.getItem/setItem` lanzan `SecurityError` y `window.AudioContext` no existe.
- **Pasos:** abrir la partida; pulsar dos veces el botón de sonido; jugar un paso con «Jugada de la IA».
- **Resultado esperado:** la partida carga, el botón conmuta (la preferencia vale solo para la sesión), el paso se juega y no hay errores de página.
- **Evidencia:** `tests/evidence/<fecha>/TC-359/` (capturas).
