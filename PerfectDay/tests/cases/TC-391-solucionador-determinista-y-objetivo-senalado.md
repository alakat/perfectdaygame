---
id: TC-391
type: test
title: "El solucionador es determinista y admite el objetivo «elimina a X»"
status: vigente
tags: [test, alternativo, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-391 — El solucionador es determinista y admite el objetivo «elimina a X»

- **Tipo:** camino alternativo
- **Nivel:** unitario (Vitest)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** primer puzle empaquetado y una variante con objetivo `eliminar` sobre B1.
- **Pasos:** resolver dos veces el mismo puzle; cambiar el objetivo a «elimina a B1» y resolver.
- **Resultado esperado:** las dos resoluciones son idénticas; la variante es válida, tiene solución y su enunciado de objetivo nombra a B1.
- **Evidencia:** `tests/evidence/<fecha>/TC-391/` (determinismo.json).
