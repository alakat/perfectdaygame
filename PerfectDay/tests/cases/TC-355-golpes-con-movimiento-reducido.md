---
id: TC-355
type: test
title: "Con prefers-reduced-motion la partida animada se juega sin errores"
status: vigente
tags: [test, error-path, nivel-e2e, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola1-tablero.spec.ts]
  related: [DEC-042]
---

# TC-355 — Con prefers-reduced-motion la partida animada se juega sin errores

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 11, `anim=0.05`, `ia=0`; navegador con `prefers-reduced-motion: reduce`.
- **Pasos:** activar «IA juega por mí» y dejar que la partida termine.
- **Resultado esperado:** se muestran golpes (sin sacudida ni desplazamiento del número), la partida llega a la pantalla de fin y no hay errores de página.
- **Evidencia:** `tests/evidence/<fecha>/TC-355/` (capturas).
