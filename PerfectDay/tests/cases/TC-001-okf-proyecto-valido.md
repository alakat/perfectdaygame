---
id: TC-001
type: test
title: "El OKF del proyecto es un grafo válido"
status: vigente
tags: [test, okf, happy-path]
relations:
  traces_to: [REQ-072, DEC-013]
---

# TC-001 — El OKF del proyecto es un grafo válido

- **Tipo:** camino feliz
- **Data set:** Data set: el propio OKF del proyecto (okf/, decisions/, GLOSARIO.md, tests/cases, descriptores de tests/data).
- **Pasos:** Ejecutar `python3 tools/validate_okf.py --json` sobre el proyecto.
- **Resultado esperado:** Exit 0, 0 errores; recuento de documentos y aristas tipadas en la evidencia.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-001/`).
