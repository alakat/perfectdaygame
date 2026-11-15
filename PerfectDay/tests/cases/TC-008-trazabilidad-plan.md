---
id: TC-008
type: test
title: "Todos los requisitos de la iteración 1 están cubiertos por el plan y los Must por alguna decisión o especificación"
status: vigente
tags: [test, okf, happy-path]
relations:
  traces_to: [REQ-072, ESP-003]
---

# TC-008 — Todos los requisitos de la iteración 1 están cubiertos por el plan y los Must por alguna decisión o especificación

- **Tipo:** camino feliz
- **Data set:** okf/requisitos, okf/plan, decisions.
- **Pasos:** Leer el frontmatter de todos los REQ; comprobar que cada REQ con tag iteracion-1 aparece en `traces_to` de ESP-003 y que cada REQ Must aparece en `traces_to`/`related` de al menos una DEC o ESP, o enlaza a alguna DEC.
- **Resultado esperado:** 0 requisitos sin cobertura; la lista de cobertura queda en la evidencia.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-008/`).
