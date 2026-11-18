---
id: TC-423
type: test
title: "Dificultad en estrellas y «Puzle siguiente»"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-423 — Dificultad en estrellas y «Puzle siguiente»

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** los puzles empaquetados; un puzle sin `solved`; un id que no está en la lista.
- **Pasos:** calcular las estrellas de cada puzle y el siguiente de cada uno.
- **Resultado esperado:** las estrellas (1 a 3, por posiciones exploradas) no bajan a lo largo de la lista y el primero tiene 1; sin datos, 1 estrella; el siguiente sigue el orden de la lista, el último no tiene y un id desconocido tampoco.
- **Evidencia:** `tests/evidence/<fecha>/TC-423/` (dificultad.json).
