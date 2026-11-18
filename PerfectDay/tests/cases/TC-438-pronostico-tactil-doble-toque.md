---
id: TC-438
type: test
title: "En táctil, primer toque pronóstico y segundo confirma"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-048, DEC-053]
---

# TC-438 — En táctil, primer toque pronóstico y segundo confirma

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, navegador con `hasTouch`)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `ia=40`, `anim=0`, `ejercito=soldier,lancer` en un contexto táctil.
- **Pasos:** tocar el objetivo; tocarlo otra vez.
- **Resultado esperado:** el primer toque muestra `pronostico` sobre esa casilla sin enviar nada; el segundo envía la intención y el registro muestra el ataque.
- **Evidencia:** `tests/evidence/<fecha>/TC-438/` (capturas).
