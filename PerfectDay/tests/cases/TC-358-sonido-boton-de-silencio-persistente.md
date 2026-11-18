---
id: TC-358
type: test
title: "El sonido se pide con los eventos y el silencio sobrevive a recargar"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola1-tablero.spec.ts]
  related: [DEC-042]
---

# TC-358 — El sonido se pide con los eventos y el silencio sobrevive a recargar

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`.
- **Pasos:** jugar cuatro pasos con «Jugada de la IA»; leer `window.__pdSonido`; pulsar el botón de sonido; recargar; jugar tres pasos más; volver a activar el sonido.
- **Resultado esperado:** con sonido se piden sonidos (entre ellos «turno») sin crear AudioContext bajo automatización; el botón pasa a «Sonido: no» y guarda `pd.sonido=0`; tras recargar sigue en silencio y no se pide ningún sonido; al reactivar guarda `pd.sonido=1`.
- **Evidencia:** `tests/evidence/<fecha>/TC-358/` (capturas).
