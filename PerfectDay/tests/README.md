# Tests de PerfectDay

## Iteración 0 (análisis y plan): validación del OKF

Los casos TC-001..TC-009 comprueban que la base de conocimiento (`okf/`, `decisions/`, `GLOSARIO.md`) es un grafo válido, que el validador detecta los errores (caminos de error con data sets en `tests/data/`), que los generadores son idempotentes, que el OKF se exporta a HTML, que el plan y las historias de usuario cubren todos los requisitos de la iteración 1 (y cada HU tiene TC de camino feliz y de error) y que el validador detecta plantillas HU incompletas (TC-009, E10).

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

## F0: código (unitarios, E2E y despliegue)

```bash
pnpm install
pnpm run check      # formato, lint, tipos, unitarios (Vitest), build y E2E (Playwright)
pnpm test           # solo unitarios → tests/results/unit.json
pnpm e2e            # solo E2E → capturas en tests/evidence/<fecha>/<TC>/ y tests/results/e2e.json
python3 tests/run_tests.py   # todo, incluido Docker (TC-022), e informe único report.html
```

`run_tests.py` lanza Vitest y Playwright y agrega sus resultados (DEC-023): TC-020/021 (E2E), TC-022 (Docker Compose; sin Docker en marcha queda **NO EJECUTADO**, nunca PASS) y TC-023 (unitarios). En un test E2E, el título empieza por su TC y las capturas se toman con `evidencia(page, "paso")` de `tests/e2e/evidence.ts`. Requisitos adicionales: Node 24+, pnpm 10 y `pnpm exec playwright install chromium`.

## F1: contenido (packages/content)

```bash
pnpm --filter @perfectday/content migrate   # .properties originales → packages/content/data/{catalog.json,maps/*.tmj}
pnpm test                                   # incluye TC-125..130, TC-137..140 (parte de contenido)
```

La migración valida el catálogo y los mapas antes de escribir (nunca deja un catálogo parcial) y deja el informe de diferencias en `tests/evidence/<fecha>/migracion/informe-migracion.md`. Los tests de contenido guardan sus evidencias (JSON de errores, informe, salida de la CLI) en `tests/evidence/<fecha>/<TC>/`.

## F2: cliente mínimo jugable (apps/client, T2.3)

```bash
pnpm test    # TC-024: LocalConnection, registro de combate, pila visible, resaltados, proyección
pnpm e2e     # TC-164..167 (HU-032/HU-033), TC-025 (partida completa contra la IA), TC-026 (botones)
```

Los E2E juegan en el navegador sin servidor de partida (conexión local con rules-core y la IA). Opciones por query string para que las partidas sean reproducibles y rápidas: `modo=practica|hotseat`, `semilla=N`, `anim=0..1` (0 = sin animaciones), `ia=ms` (pausa de la IA), `rechazar=Attack` (el «servidor» de prueba rechaza la siguiente intención de ese tipo, TC-167), `ejercito=soldier,archer`, `vista=iso`. El botón «Jugada de la IA» y la casilla «IA juega por mí» dejan que la IA proponga las intenciones del jugador.

## Iteración 1 (desarrollo)

Los casos **TC-100..TC-299** son las definiciones de test de las historias de usuario (`okf/hu/`), generadas por `tools/gen_hu.py` (fuente de verdad: no editarlos a mano). Tienen `status: borrador` y el tag `pendiente-implementacion`: `run_tests.py` solo ejecuta los casos registrados en su lista `CASES` (hoy TC-001..TC-009 y TC-020..TC-023) y el informe lista el resto como "pendiente de implementación". Cada TC indica su nivel (unitario, integración, E2E), su hito y que su evidencia irá a `tests/evidence/<fecha>/<TC>/`; al implementarse se registra en `CASES` (o en el lanzador de Vitest/Playwright) y pasa a `vigente`.

Se añadirán: Vitest (núcleo de reglas, determinismo, protocolo con cliente falso) y Playwright (E2E de dos jugadores con capturas), con el mismo esquema de evidencias e informe (ver [[REQ-072]] en el OKF).
