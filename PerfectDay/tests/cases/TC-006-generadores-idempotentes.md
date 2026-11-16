---
id: TC-006
type: test
title: "Los generadores de requisitos, decisiones e historias de usuario son idempotentes"
status: vigente
tags: [test, okf, happy-path]
relations:
  traces_to: [DEC-013]
---

# TC-006 — Los generadores de requisitos, decisiones e historias de usuario son idempotentes

- **Tipo:** camino feliz
- **Data set:** Ficheros generados del proyecto.
- **Pasos:** Calcular el hash de okf/requisitos, decisions, okf/hu y tests/cases, ejecutar `tools/gen_requisitos.py`, `tools/gen_decisiones.py` y `tools/gen_hu.py` y recalcular.
- **Resultado esperado:** Los hashes antes y después coinciden (lo publicado es exactamente lo que genera la fuente de verdad).
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-006/`).
