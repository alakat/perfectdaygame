---
id: TC-426
type: test
title: "La acción que el puzle prohíbe se rechaza con su motivo"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-puzles.spec.ts]
  related: [DEC-050]
---

# TC-426 — La acción que el puzle prohíbe se rechaza con su motivo

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** puzle `concentrar`.
- **Pasos:** abrir `?modo=puzle&id=concentrar`; pulsar «¡A por ellos!».
- **Resultado esperado:** el enunciado dice que no se puede cargar; la dificultad es de 3 estrellas; aparece el aviso de rechazo normal con motivo INTENCION_PROHIBIDA y el texto «En este puzle no se puede cargar»; el puzle sigue en curso con 1 activación usada.
- **Evidencia:** `tests/evidence/<fecha>/TC-426/` (capturas).
