---
id: TC-414
type: test
title: "Tutorial: lección 3 en el navegador con localStorage denegado"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-414 — Tutorial: lección 3 en el navegador con localStorage denegado

- **Tipo:** camino alternativo / error
- **Nivel:** E2E (Playwright, partida local, acceso a localStorage denegado)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 3 por URL; `window.localStorage` lanza SecurityError.
- **Pasos:** señalar «Esperar» (fila fantasma) y pulsarlo; al recuperar el turno, mover a una casilla resaltada y pulsar «Terminar».
- **Resultado esperado:** aparece la fila fantasma al señalar «Esperar»; la guía recorre los cuatro pasos y se completa; avisa de que no se guardó el progreso; ofrece la lección 4; sin casillas de guía al terminar.
- **Evidencia:** `tests/evidence/<fecha>/TC-414/` (capturas).
