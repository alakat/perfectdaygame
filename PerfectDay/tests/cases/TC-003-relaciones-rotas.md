---
id: TC-003
type: test
title: "El validador detecta relaciones y enlaces rotos"
status: vigente
tags: [test, okf, error-path]
relations:
  traces_to: [DEC-013]
  depends_on: [DS-002]
---

# TC-003 — El validador detecta relaciones y enlaces rotos

- **Tipo:** camino de error
- **Data set:** DS-002.
- **Pasos:** Validar `tests/data/DS-002-okf-relacion-rota`.
- **Resultado esperado:** Exit 1; exactamente 1×E6 y 2×E7; ningún error por el enlace dentro de código.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-003/`).
