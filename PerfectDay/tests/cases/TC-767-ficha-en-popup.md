---
id: TC-767
type: test
title: "«Ficha completa» abre la ficha de unidad en un popup que se cierra con Escape y devuelve el foco"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, REQ-093, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077, DEC-078]
---

# TC-767 — «Ficha completa» abre la ficha de unidad en un popup que se cierra con Escape y devuelve el foco

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-062]], [[REQ-093]] (carril U, ESP-012 §7.2, tarea U2-02)
- **Datos de prueba:** práctica, semilla 7, `anim=0&ia=0`, 1440 × 900.
- **Pasos:** comprobar que no hay ficha fija en la columna lateral; pulsar «Ficha completa» de la unidad activa; pulsar Escape; señalar una unidad rival en el tablero, abrir su ficha y pulsar «ver la activa»; cerrar con el aspa.
- **Resultado esperado:** sin abrirla no hay ninguna ficha en la pantalla; «Ficha completa» abre un diálogo modal con la ficha de esa unidad (atributos, PV, acciones); Escape lo cierra y el foco vuelve al botón «Ficha completa»; la ficha de la rival cambia a la activa con «ver la activa» sin cerrar el diálogo; el aspa lo cierra.
- **Evidencia:** `tests/evidence/<fecha>/TC-767/`: capturas numeradas por paso (`NN-<paso>.png`).
