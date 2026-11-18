---
id: TC-416
type: test
title: "Tutorial: lección 4 en el navegador, mover fuera del aura no avanza"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-416 — Tutorial: lección 4 en el navegador, mover fuera del aura no avanza

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 4 por URL.
- **Pasos:** mover el Lancero a [4,2] (fuera del aura).
- **Resultado esperado:** la guía sigue en el paso 1 «Entra en el aura» y el marco sigue señalando el aura.
- **Evidencia:** `tests/evidence/<fecha>/TC-416/` (capturas).
