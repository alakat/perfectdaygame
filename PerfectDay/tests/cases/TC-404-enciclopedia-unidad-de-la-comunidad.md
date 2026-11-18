---
id: TC-404
type: test
title: "Enciclopedia: unidad de la comunidad con autor, versión y arma nueva"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, enciclopedia]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-051, DEC-016, DEC-036]
---

# TC-404 — Enciclopedia: unidad de la comunidad con autor, versión y arma nueva

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, servidor falso `?falso=1`)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** «Guardia de Carla», publicada por Carla en el servidor falso con el arma nueva «Alabarda».
- **Pasos:** abrir `?modo=enciclopedia&falso=1`; buscar «guardia de carla»; pulsar su primera acción.
- **Resultado esperado:** la pantalla usa el catálogo vigente; la unidad aparece marcada como de la comunidad, con autor Carla, versión 1 y su sprite; su arma Alabarda tiene entrada propia y enlaza de vuelta a la unidad.
- **Evidencia:** `tests/evidence/<fecha>/TC-404/` (capturas).
