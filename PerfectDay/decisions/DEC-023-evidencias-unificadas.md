---
id: DEC-023
type: decision
title: "Evidencias de todos los niveles en un único informe"
status: vigente
tags: [decision, documentacion, calidad, nivel-media]
relations:
  traces_to: [REQ-072]
  related: [DEC-013, DEC-022]
---

# DEC-023 — Evidencias de todos los niveles en un único informe

```text
ID:            DEC-023
Fecha:         2026-11-15
Nivel:         media
Título:        Evidencias de todos los niveles en un único informe
Decisión:      Cada nivel de test deja sus resultados en tests/results/ (unit.json de
               Vitest, e2e.json del reporter de Playwright) y sus capturas en
               tests/evidence/<fecha>/<TC>/; tests/run_tests.py es el único que
               genera tests/results/report.html y agrega los casos OKF, unitarios,
               E2E y de despliegue. Los títulos de test E2E empiezan por su TC (p.
               ej. «TC-020 …») y las capturas se toman con la fixture evidencia(page,
               paso). Un caso sin ejecución (p. ej. Docker parado) se informa como NO
               EJECUTADO, nunca como PASS.
Razón:         La regla global de evidencias pide un informe único legible por
               humanos con las capturas embebidas. Un solo agregador evita dos
               informes divergentes; el enlace por ID de TC mantiene la trazabilidad
               TC → HU → REQ.
Trazabilidad:  Especificación: tests/README.md
               Requisitos/HU: REQ-072
               Código: tests/run_tests.py, tests/e2e/evidence.ts, tests/e2e/evidence-reporter.ts, vitest.config.ts
Relacionadas:  [[DEC-013]], [[DEC-022]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
