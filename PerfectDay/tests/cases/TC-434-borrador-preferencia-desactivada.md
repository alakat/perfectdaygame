---
id: TC-434
type: test
title: "Con la preferencia desactivada el movimiento se envía al instante"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-053]
---

# TC-434 — Con la preferencia desactivada el movimiento se envía al instante

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `ia=40`, `anim=0`; localStorage del navegador de la prueba.
- **Pasos:** pulsar `pref-borrador`; mover; recargar la página.
- **Resultado esperado:** el movimiento se confirma al instante (+1), no hay «Deshacer» y «Mover» queda deshabilitado; tras recargar la preferencia sigue desactivada.
- **Evidencia:** `tests/evidence/<fecha>/TC-434/` (capturas).
