---
id: ACC-001
type: doc
title: Registro de acciones del proyecto
status: vigente
tags: [acciones, bitacora, roadmap]
relations:
  refines: [OKF-INDEX]
  related: [ESP-003, DEC-INDEX]
---

# ACC-001 — Registro de acciones

Bitácora de lo que se hace sobre PerfectDay (de la más reciente a la más antigua) y de lo que queda por hacer. Cada entrada enlaza las decisiones y documentos que produce. Para retomar el proyecto en una sesión nueva: leer esta página, después [[DEC-INDEX]] y [[ESP-003]].

## Próximas acciones

| ID | Acción | Estado | Bloqueada por |
|---|---|---|---|
| ACC-NEXT-01 | Miki revisa el análisis ([[ANA-000]]), los requisitos ([[FEAT-001]]) y el plan ([[ESP-003]]) | pendiente | — |
| ACC-NEXT-02 | Aprobar o ajustar las decisiones aún propuestas DEC-001..006 y 008..013 (sobre todo [[DEC-002]] y [[DEC-012]]) | hecho (2026-11-15) | — |
| ACC-NEXT-03 | Responder las 7 preguntas abiertas de [[ESP-003]] §4 | hecho (2026-11-07) | — |
| ACC-NEXT-04 | Decidir dónde vive el repositorio nuevo (repo propio frente a carpeta en `GIT/`) y regularizar el estado git de los módulos Java movidos | hecho (2026-11-15, [[DEC-021]]) | — |
| ACC-NEXT-05 | F0 Sprint Zero: monorepo, CI, evidencias, HU de la iteración 1 | hecha (2026-11-15) | — |
| ACC-NEXT-06 | Revisar las HU ([[HU-INDEX]]); Docker Compose ya probado (TC-022 PASS) | pendiente | — |
| ACC-NEXT-07 | F1: contenido (carril A) y núcleo de reglas (carril B) en paralelo, hacia H1 | hecha (2026-11-16, H1) | — |
| ACC-NEXT-08 | Revisar las decisiones propuestas [[DEC-026]] y [[DEC-027]] | hecho (2026-11-16, aprobadas tal cual) | — |
| ACC-NEXT-09 | F2 vertical slice (spike Colyseus/Nakama, sala, protocolo, tablero) hacia H2 | hecha (2026-11-16, H2) | — |
| ACC-NEXT-10 | Miki prueba el vertical slice en dos navegadores (instrucciones en `tests/README.md`, sección «Probarlo tú») | pendiente | — |
| ACC-NEXT-11 | Corregir el aviso de React «Maximum update depth» con `ia=0&anim=0` | pendiente | — |
| ACC-NEXT-12 | F3 (cuentas OAuth, lobby, chat, preparación, ejército, mapas) hacia H3 | integrada (2026-11-16); cierre de H3 pendiente | ACC-NEXT-13..16 |
| ACC-NEXT-13 | Revisar [[DEC-034]] (reglas del lobby y la preparación) | pendiente | — |
| ACC-NEXT-14 | Credenciales OAuth reales de Google y Discord (pasos en `tests/README.md`) | pendiente | — |
| ACC-NEXT-15 | Ejecutar `python3 tests/run_tests.py` completo con la máquina descargada (incluye TC-022 Docker con partida por nginx) | pendiente | — |
| ACC-NEXT-16 | Pixel art (TA.1-TA.4) | aparcado (2026-11-16) | cerrar el estilo visual de EDV (PEN-002) |

## Historial

### 2026-11-16 — F3 integrada (cuentas, lobby, preparación, ejército, despliegue, bot)

- **Qué:** contrato entre carriles en `packages/protocol/src/lobby.ts`; carril S (servidor) y carril C (cliente) con subagentes en paralelo, integrados; previsualización del ejército con el módulo compartido; E2E del flujo completo contra el servidor real. Decisiones [[DEC-033]], [[DEC-034]] (propuesta) y [[DEC-035]].
- **Checkpoint de foco:** el evaluador aislado vio dispersión (PerfectDay por delante de «Road to 1 de diciembre» y F3 abierta sin probar F2). Decisión de Miki: seguir con F3 hasta H3 como cambio consciente; pixel art aparcado hasta cerrar el estilo visual de EDV.
- **Hallazgos al integrar:** la vuelta tras recargar fallaba (4003) por la doble ejecución de efectos de React StrictMode con un token de reconexión de un solo uso; el registro de combate quedaba vacío al volver; dos suposiciones erróneas de los tests (fin de partida antes de la desconexión y reloj que no cambia en partidas cortas).
- **Validación:** 202 tests unitarios y de integración en verde; E2E contra servidor real 4/4 estables; los E2E del cliente con Phaser fallan de forma intermitente con la máquina muy cargada (load average 40-94) y pasan sueltos con la máquina tranquila. Batería completa pendiente (ACC-NEXT-15).

### 2026-11-16 — F2: hito H2 (vertical slice multijugador)

- **Qué:** spike T2.0 (Colyseus confirmado, [[DEC-029]]); protocolo T2.1; sala autoritativa T2.2 y cliente con tablero T2.3 hechos por subagentes en paralelo e integrados; conexión remota del cliente y E2E con dos navegadores. Decisiones [[DEC-030]], [[DEC-031]] y [[DEC-032]].
- **Hallazgos:** la semilla viajaba a los clientes (contra DEC-008), corregido; React StrictMode abría dos conexiones y la segunda chocaba con la sala llena, corregido; el test de reconexión no comprobaba de verdad la desconexión, endurecido.
- **Validación:** `pnpm run check` en verde (144 unitarios y de integración, 11 E2E); `python3 tests/run_tests.py` 64/64 PASS con evidencias en `tests/evidence/2026-11-16/`; partida completa a través de Docker y nginx.

### 2026-11-16 — F1: hito H1 (simulación determinista)

- **Qué:** contrato de tipos del catálogo resuelto; carril A (contenido: esquema, migración, mapas Tiled) y carril B (núcleo de reglas) con subagentes en worktrees paralelos, integrados en la rama; T1.7 IA heurística (`packages/ai`) y simulador (`apps/sim`). Corrección al integrar: parámetros de «¡A por ellos!» p0 = decay = 0.45. Decisiones [[DEC-025]]..[[DEC-028]]; [[DEC-026]] y [[DEC-027]] quedan propuestas para revisión de Miki.
- **Hallazgo:** con acercamiento en línea recta, 6/100 partidas se bloqueaban (roca de coste 3 frente a MOV 2); con Dijkstra, 100/100 terminan.
- **Validación:** `pnpm run check` en verde (109 unitarios, 3 E2E); `python3 tests/run_tests.py` 50/50 PASS con evidencias en `tests/evidence/2026-11-16/`; `apps/sim` 100 partidas, 0 atascadas.

### 2026-11-15 — F0 Sprint Zero

- **Qué:** monorepo TypeScript (servidor Fastify con /health, cliente Vite + React, protocolo Zod con sobre versionado, rules-core, content, sim), CI de GitHub Actions filtrada a PerfectDay/, Playwright con evidencias, Docker Compose con healthchecks, 40 HU y 83 TC de la iteración 1. Decisiones [[DEC-022]] (versiones y herramientas), [[DEC-023]] (informe de evidencias único) y [[DEC-024]] (HU y TC generados). ESP-002 y ESP-003 alineados con [[DEC-012]] («¡A por ellos!» en H1).
- **Validación:** `python3 tests/run_tests.py` 13/13 PASS (TC-022 con Docker incluido), 0 FAIL; `pnpm run check` en verde.

### 2026-11-15 — Aprobación de las decisiones propuestas y repositorio

- **Qué:** Miki aprueba DEC-001..006 y 008..013; todas las decisiones pasan a vigentes. Ajustes: «¡A por ellos!» entra en el MVP por ser regla central ([[DEC-012]], [[REQ-012]] pasa a Must/iteración 1, tarea T1.6b en [[ESP-003]]); al aprobar [[DEC-011]] fija que nunca habrá 3D: MVP en vista cenital 2D con sprites sencillos y vista isométrica 2D después ([[DEC-020]]). El proyecto vive en el repositorio local GIT ([[DEC-021]]): commit local en rama propia con el traslado de los módulos Java y el OKF, sin push.
- **Impacto:** 21 decisiones vigentes; 45 requisitos en la iteración 1; F0 Sprint Zero desbloqueada.

### 2026-11-07 — Decisiones de Miki sobre las 7 preguntas abiertas

- **Qué:** Miki responde las preguntas de [[ESP-003]] §4. Se confirma [[DEC-007]] (corregir lanza, área de hechizo y PM) y se registran [[DEC-014]] (sin línea de visión), [[DEC-015]] (movimiento de coste fijo), [[DEC-016]] (unidades compartidas libremente), [[DEC-017]] (OAuth desde el MVP), [[DEC-018]] (corregir BUG-012/019/021; daño entero, 121 y no 1,21) y [[DEC-019]] (pixel art con IA desde la iteración 1).
- **Impacto:** nuevo [[REQ-065]] (arte); REQ-003/004/005/007/014/022/023/038/050/071 ajustados; plan con carril de arte y OAuth (~52 jornadas); [[DEC-012]] amplía el alcance del MVP (arte + OAuth).

### 2026-11-07 — Iteración 0: análisis y plan

- **Qué:** análisis completo del código Java original (354 ficheros, ~33,7k LOC) con 4 subagentes en paralelo (reglas y datos; motor, IA y red; lobby, ejércitos y web; gráficos y mapas), síntesis en el OKF, 47 requisitos, catálogo de features, 13 decisiones propuestas y plan de desarrollo (pila, arquitectura, esquema de contenido, plan de trabajo). Segunda opinión de ChatGPT sobre la pila: coincide con la recomendación.
- **Produce:** `okf/juego/` (ANA-000..011 + fuentes ANA-A..D), `okf/requisitos/` (REQ-001..074, FEAT-001), `okf/plan/` (ESP-001..004), `decisions/` (DEC-001..013), `GLOSARIO.md`, `tools/` (generadores y validador), `tests/` (TC de validación del OKF).
- **Validación:** `tests/run_tests.py` 8/8 PASS (5 caminos felices, 3 de error) con evidencias en `tests/evidence/2026-11-07/` e informe `tests/results/report.html`; grafo OKF de 101 documentos y 534 aristas tipadas sin errores; sitio navegable en `build/okf-site/index.html`.
- **Foco:** registrado en FOCO como tarea de baja prioridad; no compite con «Road to 1 de diciembre».
- **Hallazgo de git:** la raíz del repositorio es `/Users/miki/Desarrollo/GIT`; los módulos Java aparecen como borrados en sus rutas antiguas porque se movieron a `PerfectDay/` sin commit. No se ha tocado git.
