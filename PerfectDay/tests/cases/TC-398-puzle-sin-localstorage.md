---
id: TC-398
type: test
title: "Puzle con localStorage no disponible: se juega y avisa de que no se guardó"
status: vigente
tags: [test, error, nivel-e2e, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-puzles.spec.ts]
  related: [DEC-050]
---

# TC-398 — Puzle con localStorage no disponible: se juega y avisa de que no se guardó

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** puzle `alcance`; navegador con localStorage que lanza al leer y al escribir.
- **Pasos:** abrir el puzle por URL; resolverlo; volver a la lista.
- **Resultado esperado:** el puzle se juega y se resuelve igual; el resultado avisa de que no se pudo guardar el progreso; la lista lo sigue mostrando pendiente.
- **Evidencia:** `tests/evidence/<fecha>/TC-398/` (capturas).
