# Tests de PerfectDay

## Iteración 0 (análisis y plan): validación del OKF

Los casos TC-001..TC-008 comprueban que la base de conocimiento (`okf/`, `decisions/`, `GLOSARIO.md`) es un grafo válido, que el validador detecta los errores (caminos de error con data sets en `tests/data/`), que los generadores son idempotentes, que el OKF se exporta a HTML y que el plan cubre todos los requisitos de la iteración 1.

```bash
# desde la raíz del proyecto (PerfectDay/)
python3 tests/run_tests.py          # ejecuta todos los casos, guarda evidencias y genera el informe
python3 tools/validate_okf.py       # solo valida el grafo del OKF
```

Requisitos: Python 3 con PyYAML, Google Chrome (capturas headless) y el conversor `md2html` (`~/.claude/tools/md_to_html/converter.py`).

## Estructura

| Ruta | Contenido | Git |
|---|---|---|
| `tests/cases/` | Definición de casos `TC-NNN-<slug>.md` (type: test) | sí |
| `tests/data/` | Data sets `DS-NNN-<slug>/` y su descriptor `DS-NNN-<slug>.md` | sí |
| `tests/evidence/<AAAA-MM-DD>/<TC>/` | Evidencias: capturas, logs, JSON del validador, HTML exportados | no |
| `tests/results/` | `report.html` (autocontenido, capturas embebidas) y `results-<fecha>.json` | no |

## Iteración 1 (desarrollo)

Se añadirán: Vitest (núcleo de reglas, determinismo, protocolo con cliente falso) y Playwright (E2E de dos jugadores con capturas), con el mismo esquema de evidencias e informe (ver [[REQ-072]] en el OKF).
