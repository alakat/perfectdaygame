---
id: TC-009
type: test
title: "El validador detecta plantillas HU incompletas, desordenadas o con ID distinto"
status: vigente
tags: [test, okf, error-path]
relations:
  traces_to: [DEC-013, HU-INDEX]
  depends_on: [DS-005]
---

# TC-009 — El validador detecta plantillas HU incompletas, desordenadas o con ID distinto

- **Tipo:** camino de error
- **Data set:** DS-005.
- **Pasos:** Validar `tests/data/DS-005-okf-plantilla-hu` en modo data set.
- **Resultado esperado:** Exit 1; exactamente 3×E10 (campo Errores ausente, ID de plantilla distinto del frontmatter, Beneficio antes de Acción) y ningún otro código.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-009/`).
- **Camino feliz asociado:** TC-002 valida en DS-001 una HU completa (X-HU-001) sin errores.
