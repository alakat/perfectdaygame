---
id: TC-007
type: test
title: "El OKF se exporta a un sitio HTML navegable"
status: vigente
tags: [test, okf, happy-path]
relations:
  traces_to: [DEC-013]
---

# TC-007 — El OKF se exporta a un sitio HTML navegable

- **Tipo:** camino feliz
- **Data set:** el OKF completo del proyecto.
- **Pasos:** Generar el sitio con `build_site.py` (md2html, resuelve `[[ID]]` por id) sobre el proyecto excluyendo el código Java y el contenido de los data sets; capturar con Chrome headless el índice del sitio, `okf/INDEX`, ESP-001, FEAT-001 y ANA-004.
- **Resultado esperado:** exit 0; ninguna página con enlaces marcados como rotos (`broken-link`); existen las 5 páginas esperadas y sus 5 capturas.
- **Ejecución:** `python3 tests/run_tests.py` (evidencias en `tests/evidence/<fecha>/TC-007/`).
