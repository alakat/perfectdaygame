---
id: TC-812
type: test
title: "Una activación completa solo con teclado, atajos H, F y P, la línea de tiempo con el tabulador, foco visible y zonas de 40 × 40 px"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-099, REQ-091, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077, DEC-078]
---

# TC-812 — Una activación completa solo con teclado, atajos H, F y P, la línea de tiempo con el tabulador, foco visible y zonas de 40 × 40 px

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-099]], [[REQ-091]] (carril U, ESP-012 §7.2, tarea U3-01; ESP-011 §7)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900; movimiento en borrador activado (el valor por defecto).
- **Pasos:** medir los botones visibles de la pantalla y el conmutador «IA juega por mí»; enfocar la primera ficha de la línea de tiempo y recorrerla con el tabulador; pulsar H, F y P (con la ficha abierta, P no actúa) y cerrar con Escape; con Intro terminar activaciones hasta que una unidad pueda mover; pulsar 1, mover el cursor de casilla con las flechas, Intro para mover, Z para deshacer, repetir el movimiento e Intro para terminar; jugar con «Jugada de la IA» hasta que la unidad activa tenga un arma con objetivo; pulsar su número, una flecha e Intro.
- **Resultado esperado:** todos los botones visibles miden al menos 40 × 40 px; el tabulador recorre las fichas en orden de actuación (1, 2, 3…), con borde de foco dorado de 3 px y tooltip, y sale de la línea tras la última; H abre la leyenda, F la ficha de la unidad activa y P conmuta la zona de peligro; la primera flecha pone el cursor en una casilla de destino, las flechas lo mueven casilla a casilla e Intro mueve la unidad allí (borrador); Z la devuelve a su casilla; Intro sin acción elegida termina la activación y se confirman el movimiento y el fin; con el arma elegida, el cursor va a un objetivo, se ve el pronóstico e Intro envía el ataque.
- **Evidencia:** `tests/evidence/<fecha>/TC-812/`: capturas numeradas por paso (`NN-<paso>.png`).
