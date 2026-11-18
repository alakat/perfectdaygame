---
id: TC-396
type: test
title: "Fallar el puzle, ver la solución en texto y reintentar"
status: vigente
tags: [test, error, nivel-e2e, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-puzles.spec.ts]
  related: [DEC-050]
---

# TC-396 — Fallar el puzle, ver la solución en texto y reintentar

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** puzle `alcance` por URL (`?modo=puzle&id=alcance`).
- **Pasos:** terminar la activación sin actuar; pulsar «Ver solución»; pulsar «Reintentar»; resolverlo.
- **Resultado esperado:** aparece «No era por ahí» y no se guarda nada; «Ver solución» lista en texto los pasos de la solución precalculada en los datos del puzle (carril H, sin buscar en el navegador) y cuántas soluciones encuentra el solucionador; «Reintentar» vuelve a la posición inicial y el puzle puede resolverse.
- **Evidencia:** `tests/evidence/<fecha>/TC-396/` (capturas).
