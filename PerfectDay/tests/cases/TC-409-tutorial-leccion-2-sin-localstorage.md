---
id: TC-409
type: test
title: "Tutorial: lección 2 con localStorage no disponible"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-409 — Tutorial: lección 2 con localStorage no disponible

- **Tipo:** camino alternativo / error
- **Nivel:** E2E (Playwright, partida local, acceso a localStorage denegado)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** lección 2 «El tiempo es la moneda» por URL; `window.localStorage` lanza SecurityError.
- **Pasos:** pulsar «Esperar»; al recuperar el turno, mover a una casilla resaltada y pulsar «Terminar»; esperar a recuperar el mando.
- **Resultado esperado:** la guía recorre los cuatro pasos (esperar, mover, terminar con más UT, recuperar el mando) y se completa; muestra el aviso de que no se pudo guardar el progreso; ofrece la lección siguiente (la 3, desde el carril G; antes era la última y no ofrecía ninguna).
- **Evidencia:** `tests/evidence/<fecha>/TC-409/` (capturas).
