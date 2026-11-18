---
id: TC-354
type: test
title: "Los golpes se muestran con animación y no retrasan nada con anim=0"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola1-tablero.spec.ts]
  related: [DEC-042]
---

# TC-354 — Los golpes se muestran con animación y no retrasan nada con anim=0

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 11, `ia=0`; primero `anim=0.15`, después `anim=0`.
- **Pasos:** activar «IA juega por mí» con animación y leer los golpes mostrados (`window.__pdGolpes`); repetir con `anim=0` hasta el fin de la partida.
- **Resultado esperado:** con animación hay golpes mostrados con texto válido («-N», «+N», «¡N!», «Fallo»), destello solo si hay daño y sacudida solo en crítico; con `anim=0` la partida termina sin mostrar ninguno y sin errores de página.
- **Evidencia:** `tests/evidence/<fecha>/TC-354/` (capturas).
