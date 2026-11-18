---
id: TC-408
type: test
title: "Tutorial: el paso no avanza si se hace otra cosa"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-408 — Tutorial: el paso no avanza si se hace otra cosa

- **Tipo:** camino alternativo / error
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** lección 1 por URL (`?modo=tutorial&leccion=1`).
- **Pasos:** en el paso 1 («Mueve») pulsar «Terminar»; esperar a recuperar el turno; después mover a una casilla resaltada.
- **Resultado esperado:** tras terminar la activación y jugar el rival, la guía sigue en el paso 1 de 3 sin completar; al mover, pasa al paso 2.
- **Evidencia:** `tests/evidence/<fecha>/TC-408/` (capturas).
