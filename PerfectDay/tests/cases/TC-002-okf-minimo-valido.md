---
id: TC-002
type: test
title: "Un grafo mínimo válido pasa la validación"
status: vigente
tags: [test, okf, happy-path]
relations:
  traces_to: [DEC-013]
  depends_on: [DS-001]
---

# TC-002 — Un grafo mínimo válido pasa la validación

- **Tipo:** camino feliz
- **Data set:** DS-001.
- **Pasos:** Validar `tests/data/DS-001-okf-valido` en modo data set.
- **Resultado esperado:** Exit 0, 0 errores (incluida la plantilla HU de X-HU-001: camino feliz del chequeo E10).
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-002/`).
