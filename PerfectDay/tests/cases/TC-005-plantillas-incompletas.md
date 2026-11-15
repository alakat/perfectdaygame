---
id: TC-005
type: test
title: "El validador detecta plantillas REQ y DEC incompletas"
status: vigente
tags: [test, okf, error-path]
relations:
  traces_to: [DEC-013]
  depends_on: [DS-004]
---

# TC-005 — El validador detecta plantillas REQ y DEC incompletas

- **Tipo:** camino de error
- **Data set:** DS-004.
- **Pasos:** Validar `tests/data/DS-004-okf-plantillas`.
- **Resultado esperado:** Exit 1; códigos E8×2 y E9.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-005/`).
