---
id: TC-004
type: test
title: "El validador detecta frontmatter inválido"
status: vigente
tags: [test, okf, error-path]
relations:
  traces_to: [DEC-013, REQ-071]
  depends_on: [DS-003]
---

# TC-004 — El validador detecta frontmatter inválido

- **Tipo:** camino de error
- **Data set:** DS-003.
- **Pasos:** Validar `tests/data/DS-003-okf-frontmatter-invalido`.
- **Resultado esperado:** Exit 1; códigos E1×2, E2, E3×2, E4, E5.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-004/`).
