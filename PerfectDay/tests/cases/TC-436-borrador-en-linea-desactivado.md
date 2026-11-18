---
id: TC-436
type: test
title: "En línea no hay borrador"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-053]
---

# TC-436 — En línea no hay borrador

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, servidor real con OAuth falso)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** cuenta falsa «Dalia», partida contra la IA del servidor en `map.vado_12x9` con soldado y arquero.
- **Pasos:** entrar en la partida; comprobar el conmutador; mover.
- **Resultado esperado:** no existe `pref-borrador`; el movimiento se confirma al instante, sin «Deshacer», y la unidad llega al destino.
- **Evidencia:** `tests/evidence/<fecha>/TC-436/` (capturas).
