---
id: TC-008
type: test
title: "Todos los requisitos de la iteración 1 están cubiertos por el plan y por historias de usuario con casos de test"
status: vigente
tags: [test, okf, happy-path]
relations:
  traces_to: [REQ-072, ESP-003, HU-INDEX]
---

# TC-008 — Todos los requisitos de la iteración 1 están cubiertos por el plan y por historias de usuario con casos de test

- **Tipo:** camino feliz
- **Data set:** okf/requisitos, okf/plan, decisions, okf/hu y tests/cases.
- **Pasos:**
  1. Leer el frontmatter de todos los REQ; comprobar que cada REQ con tag iteracion-1 aparece en `traces_to` de ESP-003 y que cada REQ Must aparece en `traces_to`/`related` de al menos una DEC o ESP, o enlaza a alguna DEC.
  2. Comprobar que cada REQ con tag iteracion-1 aparece en `traces_to` de al menos una HU de `okf/hu`.
  3. Comprobar que cada HU tiene al menos un TC con tag `happy-path` y otro con tag `error-path` cuyo `traces_to` la incluye.
- **Resultado esperado:** 0 requisitos sin cobertura de plan/DEC/ESP, 0 requisitos de iteración 1 sin HU y 0 HU sin TC de camino feliz y de error; la matriz REQ → HU y HU → TC queda en la evidencia (`cobertura.log` y captura).
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-008/`).
