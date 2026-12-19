---
id: OKF-INDEX
type: indice
title: PerfectDay — base de conocimiento (OKF)
status: vigente
tags: [indice, okf, perfectday]
relations:
  related: [GLOSARIO, DEC-INDEX, HU-INDEX]
---

# PerfectDay — base de conocimiento

PerfectDay es un juego táctico por turnos de unidades sobre rejilla, escrito en Java/Swing entre 2009 y 2015 (Miguel A. López y Juan José Sánchez). Lo distingue una **línea de tiempo sin rondas**: la pila de activación ordena a las unidades por unidades de tiempo (UT) y la iniciativa abarata cada acción. Este OKF lo describe para **rehacerlo en otra tecnología**, con multijugador y creación de unidades desde la primera iteración.

## Cómo usar esta base

- Un concepto por fichero, con frontmatter YAML (`id`, `type`, `title`, `status`, `tags`, `relations`). Las relaciones tipadas (`refines`, `depends_on`, `traces_to`, `related`, `supersedes`, `implemented_by`) forman el grafo; `[[ID]]` en el texto es solo navegación.
- Validar el grafo: `python3 tools/validate_okf.py` (ver `tests/README.md`).
- Para retomar el proyecto: [[ACC-001]] → [[DEC-INDEX]] → [[ESP-003]].
- Términos canónicos: [[GLOSARIO]].

## Mapa

| Área | Entrada | Contenido |
|---|---|---|
| El juego original | [juego/INDEX.md](juego/INDEX.md) | ANA-000 (visión general) a ANA-011 (deuda y riesgos) + 4 informes fuente (ANA-A..D) |
| Requisitos y features | [requisitos/INDEX.md](requisitos/INDEX.md) | 48 requisitos REQ con MoSCoW e iteración; [[FEAT-001]] catálogo de features y capacidades |
| Historias de usuario | [hu/INDEX.md](hu/INDEX.md) | 40 HU de la iteración 1 por épica e hito (H1..H5), matriz REQ ↔ HU, grafo de dependencias y casos de test TC-100..TC-182 ([[HU-INDEX]]) |
| Plan | [plan/INDEX.md](plan/INDEX.md) | ESP-001 pila, ESP-002 arquitectura, ESP-003 plan de trabajo, ESP-004 esquema de contenido y editor, ESP-005 spike de servidor (Colyseus frente a Nakama), ESP-006 plan de F4, ESP-007 roadmap de evolución, ESP-008 diseño de La Senda (roguelite) y ESP-009 su plan de implementación |
| Trasfondo | [lore/INDEX.md](lore/INDEX.md) | [[LORE-001]] trasfondo de La Senda y las fuentes copiadas de Prelude ([[DEC-131]]) |
| Decisiones | [../decisions/INDEX.md](../decisions/INDEX.md) | DEC-001..021 (todas vigentes desde 2026-11-15) |
| Acciones | [acciones/INDEX.md](acciones/INDEX.md) | Registro de acciones y próximos pasos |

```mermaid
graph TD
  OKF[OKF-INDEX] --> J[juego: ANA-000..011]
  OKF --> R[requisitos: REQ + FEAT-001]
  OKF --> P[plan: ESP-001..005]
  OKF --> H[hu: HU-001..040]
  OKF --> D[decisions: DEC-001..021]
  OKF --> A[acciones: ACC-001]
  J -->|related| R
  R -->|related| D
  P -->|traces_to| R
  H -->|traces_to| R
  D -->|traces_to| R
```

## Fuentes canónicas

El código Java original (`PerfectDay_Client`, `PerfectDayGame/*`, `PerfectDay_MinisDatabase`, `MapGenerator`, `perfectday-google-web`) es la fuente de verdad de las reglas del juego original. Este OKF es un destilado: si hay discrepancia, gana el código, y la discrepancia se corrige aquí.
