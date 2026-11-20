---
id: TC-617
type: test
title: "Leyenda de iconos con H y con su botón"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-063, ESP-012]
  implemented_by: [tests/e2e/v2-arte.spec.ts]
  related: [DEC-078]
---

# TC-617 — Leyenda de iconos con H y con su botón

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-063]] (carril A, ESP-012 §7.1 y ESP-011 §5.9, tarea A1-06)
- **Datos de prueba:** página `?modo=pruebas-ui`; textos de `game/ayuda.ts`.
- **Pasos:** escribir «h» y «H» en el campo de texto; pulsar H fuera de él; recorrer los grupos; cerrar con Escape; comparar el texto del tooltip de Fuerza con su fila; abrir con el botón y cerrar con Escape.
- **Resultado esperado:** escribiendo, H no abre la leyenda; fuera de un campo la abre; la leyenda tiene los cinco grupos de ESP-011 §4 con su icono, su nombre y el mismo texto que el tooltip, y la fila de sprites de las siete clases en sus dos bandos; Escape la cierra; el botón «?» la abre y, al cerrarla, el foco vuelve al botón.
- **Evidencia:** `tests/evidence/<fecha>/TC-617/`: `01-inicio.png`, `02-leyenda-con-h.png`, `03-leyenda-con-boton.png`, `04-fin.png`.
