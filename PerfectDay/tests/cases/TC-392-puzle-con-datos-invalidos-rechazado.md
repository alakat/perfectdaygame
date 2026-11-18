---
id: TC-392
type: test
title: "Un puzle con datos inválidos se rechaza sin romper la lista"
status: vigente
tags: [test, error, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-392 — Un puzle con datos inválidos se rechaza sin romper la lista

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** variantes inválidas del primer puzle: sin límite, límite 0, id con espacios, campo desconocido, casilla repetida, objetivo inexistente, sin enemigos, no objeto, id repetido, mapa desconocido, unidad inexistente y PV por encima del máximo.
- **Pasos:** validar cada variante; cargar una lista que mezcla válidos e inválidos; construir el estado de las variantes con buena forma que no encajan con el catálogo.
- **Resultado esperado:** todas las variantes se rechazan con mensaje; la lista conserva solo el puzle válido y señala los índices rechazados; construir el estado lanza PuzzleError.
- **Evidencia:** `tests/evidence/<fecha>/TC-392/` (rechazos.json).
